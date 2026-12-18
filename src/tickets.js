import { randomBytes } from 'node:crypto'

// Same values as config/concert.php in the Laravel repo
export const TICKETS = {
    festival: { label: 'Festival (Standing)', price: 350000 },
    cat1: { label: 'Category 1 (Seated)', price: 550000 },
    vip: { label: 'VIP', price: 850000 },
    vvip: { label: 'VVIP Meet & Greet', price: 1500000 },
}
export const MAX_PER_BOOKING = 4
export const HOLD_DAYS = 7

export function makeBookingCode() {
    return 'NHL-' + randomBytes(4).toString('hex').slice(0, 6).toUpperCase()
}
export function makeToken() {
    return randomBytes(32).toString('hex') // 64 chars
}
export function expiresAt() {
    return new Date(Date.now() + HOLD_DAYS * 24 * 60 * 60 * 1000).toISOString()
}
