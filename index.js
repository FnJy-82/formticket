// import { createClient } from
//     '@supabase/supabase-js'
// import dotenv from 'dotenv'
// import { TICKETS, makeBookingCode, makeToken, expiresAt } from './src/tickets.js'
// dotenv.config()
// const supabase = createClient(
//     process.env.NEXT_PUBLIC_SUPABASE_URL,
//     process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
// )
// console.log("Connected to Supabase!")

// async function insertBooking() {
//     const { data, error } = await supabase
//         .from('ticket_bookings')
//         .insert([
//             {
//                 booking_code: makeBookingCode(), full_name: 'Andi', email: 'andi@example.com',
//                 phone: '081234567890', birthdate: '2003-05-10', ticket_type: 'vip', quantity: 2,
//                 total_price: TICKETS.vip.price * 2, confirmation_token: makeToken(),
//                 confirmation_expires_at: expiresAt(),
//             },
//             {
//                 booking_code: makeBookingCode(), full_name: 'Budi', email: 'budi@example.com',
//                 phone: '081298765432', birthdate: '2002-11-02', ticket_type: 'festival', quantity: 1,
//                 total_price: TICKETS.festival.price, confirmation_token: makeToken(),
//                 confirmation_expires_at: expiresAt(),
//             },
//         ])
//         .select()

//     if (error) console.error('Insert error:', error)
//     else console.log('Data inserted:', data)
// }

// async function getBookings() {
//     const { data, error } = await supabase.from('ticket_bookings').select('*')
//     if (error) console.error('Read error:', error)
//     else console.log('Bookings:', data)
// }

// async function updateBooking() {
//     const { data, error } = await supabase
//         .from('ticket_bookings')
//         .update({ quantity: 3, total_price: TICKETS.vip.price * 3 })
//         .eq('full_name', 'Andi')
//         .select()

//     if (error) console.error('Update error:', error)
//     else console.log('Updated:', data)
// }

// async function deleteBooking() {
//     const { data, error } = await supabase
//         .from('ticket_bookings')
//         .delete()
//         .eq('full_name', 'Budi')
//         .select()

//     if (error) console.error('Delete error:', error)
//     else console.log('Deleted:', data)
// }

// async function filterAndSort() {
//     const { data } = await supabase
//         .from('ticket_bookings')
//         .select('*')
//         .gt('total_price', 500000)
//         .order('total_price', { ascending: false })
//     console.log('Filtered + sorted:', data)
// }

// await insertBooking()
// await getBookings()
// await updateBooking()
// await filterAndSort()
// await deleteBooking()
// await getBookings()

import { supabase } from './src/db.js'
import { TICKETS, makeBookingCode, makeToken, expiresAt } from './src/tickets.js'

const TABLE = 'ticket_bookings'
const COLS = 'id, booking_code, full_name, ticket_type, quantity, total_price'
const row = (full_name, ticket_type, quantity) => ({
    booking_code: makeBookingCode(), full_name, email: 'test@example.com',
    phone: '081234567890', birthdate: '2003-05-10', ticket_type, quantity,
    total_price: TICKETS[ticket_type].price * quantity,
    confirmation_token: makeToken(), confirmation_expires_at: expiresAt(),
})

function check(label, { data, error }) {
    if (error) throw new Error(`${label}: ${error.message}`)
    console.log(label, data)
    return data
}

const created = check('Inserted:', await supabase.from(TABLE)
    .insert([row('Test Andi', 'vip', 2), row('Test Budi', 'festival', 1)]).select(COLS))
const ids = created.map(r => r.id)

try {
    check('Updated:', await supabase.from(TABLE)
        .update({ quantity: 3, total_price: TICKETS.vip.price * 3 }).eq('id', ids[0]).select(COLS))
    check('Filtered + sorted:', await supabase.from(TABLE)
        .select(COLS).in('id', ids).gt('total_price', 500000).order('total_price', { ascending: false }))
} finally {
    check('Deleted:', await supabase.from(TABLE).delete().in('id', ids).select(COLS))
}
