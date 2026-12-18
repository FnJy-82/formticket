// import express from 'express'
// import cors from 'cors'
// import dotenv from 'dotenv'
// import bookingRoutes from './src/routes/bookingRoutes.js'

// dotenv.config()
// const app = express()
// const PORT = process.env.PORT || 3000

// app.use(cors())
// app.use(express.json())

// app.use('/api/bookings', bookingRoutes)

// app.get('/', (req, res) => {
//     res.send('Supabase + Express API is running')
// })

// app.listen(PORT, () => {
//     console.log(`Server running at http://localhost:${PORT}`)
// })

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import bookingRoutes from './src/routes/bookingRoutes.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({ origin: process.env.CORS_ORIGIN || false }))
app.use(express.json({ limit: '10kb' }))

app.use('/api/bookings', bookingRoutes)

app.get('/', (req, res) => {
    res.send('Supabase + Express API is running')
})

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`)
})
