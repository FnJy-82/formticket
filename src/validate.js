import { TICKETS, MAX_PER_BOOKING } from './tickets.js'

const isText = (v, max) => typeof v === 'string' && v.trim() !== '' && v.length <= max

const rules = {
    full_name: [v => isText(v, 120), 'full_name is required (max 120 characters)'],
    email: [v => isText(v, 190) && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v), 'email is not valid'],
    phone: [v => typeof v === 'string' && /^[0-9+\-\s()]{8,20}$/.test(v), 'phone is not valid'],
    birthdate: [isBirthdate, 'birthdate must be a past date (YYYY-MM-DD, after 1930-01-01)'],
    ticket_type: [v => typeof v === 'string' && Object.hasOwn(TICKETS, v), `ticket_type must be one of: ${Object.keys(TICKETS).join(', ')}`],
    quantity: [v => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= MAX_PER_BOOKING, `quantity must be 1-${MAX_PER_BOOKING}`],
}

function isBirthdate(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
    const d = new Date(`${v}T00:00:00Z`)
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return false
    return v > '1930-01-01' && v < new Date().toISOString().slice(0, 10)
}

export const FIELDS = Object.keys(rules)

// Returns the first error message, or null when all listed fields are valid
export function validate(body, fields) {
    const bad = fields.find(f => !rules[f][0](body[f]))
    return bad ? rules[bad][1] : null
}
