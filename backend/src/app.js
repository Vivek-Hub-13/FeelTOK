import "dotenv/config";
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { validateAuthConfig } from './config/auth.js'
import { requireTrustedOrigin } from './middleware/originMiddleware.js'
import authRoutes from './routes/authRoutes.js'
import inviteRoutes from './routes/inviteRoutes.js'
import emotionRoutes from './routes/emotionRoutes.js'
import userRoutes from './routes/userRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import groupRoutes from './routes/groupRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import storyRoutes from './routes/storyRoutes.js'
import emotionBlockRoutes from './routes/emotionBlockRoutes.js'

validateAuthConfig()
const app = express()

app.use(helmet())

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}))

app.use(express.json({ limit: '100kb' }))

app.use(cookieParser())
app.use(requireTrustedOrigin)
app.use('/api/auth', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
})

app.use('/api/auth', authRoutes)
app.use('/api/invitations', inviteRoutes)
app.use('/api/emotions', emotionRoutes)
app.use('/api/users', userRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/groups', groupRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/stories', storyRoutes)
app.use('/api/emotion-blocks', emotionBlockRoutes)

app.get('/', (req, res) => {
    res.json({
        message: 'FeelTok API Server',
        healthCheck: '/api/health'
    })
})

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'FeelTOK API is running'
    })
})

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err)
    const status = err.status === 400 ? 400 : 500
    res.status(status).json({ error: {
        code: status === 400 ? 'INVALID_INPUT' : 'SERVER_ERROR',
        message: status === 400 ? 'Invalid request body.' : 'An unexpected error occurred.'
    } })
})

export default app
