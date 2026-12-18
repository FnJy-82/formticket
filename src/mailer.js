import 'dotenv/config'
import nodemailer from 'nodemailer'
import { TICKETS, HOLD_DAYS } from './tickets.js'

const { MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS, API_URL } = process.env

const transport = nodemailer.createTransport({
    host: MAIL_HOST,
    port: Number(MAIL_PORT),
    secure: Number(MAIL_PORT) === 465,
    auth: { user: MAIL_USERNAME, pass: MAIL_PASSWORD },
})

export async function sendConfirmation(booking, token) {
    const link = `${API_URL}/api/bookings/confirm/${token}`
    await transport.sendMail({
        from: MAIL_FROM_ADDRESS,
        to: booking.email,
        subject: `Confirm your booking ${booking.booking_code}`,
        text: [
            `Booking ${booking.booking_code}`,
            `${booking.quantity} x ${TICKETS[booking.ticket_type].label}`,
            `Total: Rp ${booking.total_price.toLocaleString('id-ID')}`,
            '',
            `Confirm within ${HOLD_DAYS} days: ${link}`,
        ].join('\n'),
    })
}
