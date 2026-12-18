import { supabase } from '../db.js'
import { TICKETS, makeBookingCode, makeToken, expiresAt } from '../tickets.js'
import { validate, FIELDS } from '../validate.js'
import { sendConfirmation } from '../mailer.js'

const TABLE = 'ticket_bookings'
const PUBLIC_COLS =
    'id, booking_code, full_name, email, phone, birthdate, ticket_type, quantity, total_price, confirmation_expires_at, confirmed_at, created_at, updated_at'

// Log the real error, show the client a generic one
function fail(res, error) {
    console.error(error)
    return res.status(500).json({ error: 'Something went wrong' })
}

// PGRST116 = no row matched
function findError(res, error) {
    if (error.code === 'PGRST116') return res.status(404).json({ error: 'Booking not found' })
    return fail(res, error)
}

const validId = id => /^\d{1,15}$/.test(id)

// CREATE (public)
export async function createBooking(req, res) {
    const body = req.body ?? {}
    const message = validate(body, FIELDS)
    if (message) return res.status(400).json({ error: message })

    const { full_name, email, phone, birthdate, ticket_type } = body
    const quantity = Number(body.quantity)
    const token = makeToken()

    const { data, error } = await supabase
        .from(TABLE)
        .insert({
            booking_code: makeBookingCode(),
            full_name, email, phone, birthdate, ticket_type, quantity,
            total_price: TICKETS[ticket_type].price * quantity,
            confirmation_token: token,
            confirmation_expires_at: expiresAt(),
        })
        .select(PUBLIC_COLS)
        .single()

    if (error) return fail(res, error)

    try {
        await sendConfirmation(data, token)
    } catch (e) {
        console.error('Email failed:', e.message)
        await supabase.from(TABLE).delete().eq('id', data.id)
        return res.status(502).json({ error: 'Could not send the confirmation email' })
    }

    // Do not echo personal data back to a public caller
    res.status(201).json({ booking_code: data.booking_code, total_price: data.total_price })
}

// READ ALL (admin)
export async function getBookings(req, res) {
    let q = supabase.from(TABLE).select(PUBLIC_COLS).order('created_at', { ascending: false })
    if (req.query.ticket_type) q = q.eq('ticket_type', req.query.ticket_type)
    if (req.query.confirmed === 'true') q = q.not('confirmed_at', 'is', null)
    if (req.query.confirmed === 'false') q = q.is('confirmed_at', null)

    const { data, error } = await q
    if (error) return fail(res, error)
    res.json(data)
}

// READ ONE (admin)
export async function getBookingById(req, res) {
    const { id } = req.params
    if (!validId(id)) return res.status(404).json({ error: 'Booking not found' })

    const { data, error } = await supabase.from(TABLE).select(PUBLIC_COLS).eq('id', id).single()
    if (error) return findError(res, error)
    res.json(data)
}

// UPDATE (admin)
export async function updateBooking(req, res) {
    const { id } = req.params
    if (!validId(id)) return res.status(404).json({ error: 'Booking not found' })

    const body = req.body ?? {}
    const fields = FIELDS.filter(f => body[f] !== undefined)
    if (fields.length === 0)
        return res.status(400).json({ error: `Send at least one of: ${FIELDS.join(', ')}` })
    const message = validate(body, fields)
    if (message) return res.status(400).json({ error: message })

    const changes = Object.fromEntries(fields.map(f => [f, body[f]]))

    if (changes.ticket_type !== undefined || changes.quantity !== undefined) {
        const { data: current, error: e1 } = await supabase
            .from(TABLE).select('ticket_type, quantity').eq('id', id).single()
        if (e1) return findError(res, e1)

        const type = changes.ticket_type ?? current.ticket_type
        changes.quantity = Number(changes.quantity ?? current.quantity)
        changes.total_price = TICKETS[type].price * changes.quantity
    }
    changes.updated_at = new Date().toISOString()

    const { data, error } = await supabase
        .from(TABLE).update(changes).eq('id', id).select(PUBLIC_COLS).single()
    if (error) return findError(res, error)
    res.json(data)
}

// CONFIRM (public, the token is the proof)
export async function confirmBooking(req, res) {
    const { data: b, error: e1 } = await supabase
        .from(TABLE).select('id, confirmed_at, confirmation_expires_at')
        .eq('confirmation_token', req.params.token).single()

    if (e1?.code === 'PGRST116') return res.status(404).json({ state: 'invalid' })
    if (e1) return fail(res, e1)
    if (b.confirmed_at) return res.json({ state: 'already' })
    if (new Date(b.confirmation_expires_at) < new Date()) return res.status(410).json({ state: 'expired' })

    const now = new Date().toISOString()
    const { error } = await supabase
        .from(TABLE).update({ confirmed_at: now, updated_at: now })
        .eq('id', b.id).is('confirmed_at', null)

    if (error) return fail(res, error)
    res.json({ state: 'ok' })
}

// DELETE (admin)
export async function deleteBooking(req, res) {
    const { id } = req.params
    if (!validId(id)) return res.status(404).json({ error: 'Booking not found' })

    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id')
    if (error) return fail(res, error)
    if (!data.length) return res.status(404).json({ error: 'Booking not found' })
    res.status(204).send()
}
