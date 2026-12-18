import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { requireAdmin } from '../middleware/requireAdmin.js'
import {
    createBooking, getBookings, getBookingById,
    updateBooking, confirmBooking, deleteBooking,
} from '../controllers/bookingController.js'

const router = express.Router()
const createLimit = rateLimit({ windowMs: 60_000, limit: 10 })

// Public
router.post('/', createLimit, createBooking)
router.get('/confirm/:token', confirmBooking)

// Admin only
router.get('/', requireAdmin, getBookings)
router.get('/:id', requireAdmin, getBookingById)
router.put('/:id', requireAdmin, updateBooking)
router.delete('/:id', requireAdmin, deleteBooking)

export default router
