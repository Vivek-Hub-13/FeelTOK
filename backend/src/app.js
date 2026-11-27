import "dotenv/config";
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import sessionConfig from './config/session.js'
import authRoutes from './routes/authRoutes.js'
import inviteRoutes from './routes/inviteRoutes.js'
import emotionRoutes from './routes/emotionRoutes.js'

const app = express()

app.use(helmet())

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}))

app.use(express.json({ limit: '100kb' }))

app.use(sessionConfig())

app.use('/api/auth', authRoutes)
app.use('/api/invitations', inviteRoutes)
app.use('/api/emotions', emotionRoutes)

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

export default app