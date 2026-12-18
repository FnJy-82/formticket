import { timingSafeEqual } from 'node:crypto'

export function requireAdmin(req, res, next) {
    const expected = Buffer.from(process.env.ADMIN_API_KEY ?? '')
    const given = Buffer.from(req.get('x-admin-key') ?? '')

    // An unset or short key locks the admin routes
    if (expected.length < 32 || given.length !== expected.length || !timingSafeEqual(given, expected))
        return res.status(401).json({ error: 'Unauthorized' })
    next()
}
