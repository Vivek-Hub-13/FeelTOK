import session from 'express-session'
import MongoStore from 'connect-mongo'

export default function sessionConfig() {

    return session({
        name: process.env.SESSION_NAME,
        secret: process.env.SESSION_SECRET,

        resave: false,
        saveUninitialized: false,

        store: MongoStore.create({
            mongoUrl: process.env.MONGO_URI || process.env.MONGODB_URI,
            collectionName: 'sessions'
        }),

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        }
    })
}