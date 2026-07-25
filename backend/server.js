const express = require('express');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Render (and most hosts) sit behind a reverse proxy. Without this, Express
// can't tell the original request was HTTPS, and secure cookies silently
// never get set.
app.set('trust proxy', 1);

// ---- Core middleware ----
app.use(express.json());

// CLIENT_URL can be a comma-separated list, e.g.
// "http://localhost:3000,https://your-app.vercel.app"
// so the same server works in local dev and production without editing code.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim());

app.use(cors({
    origin(origin, callback) {
        // Allow non-browser requests (curl, health checks) with no origin header.
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true   // required so the session cookie is sent from React
}));

// ---- Session config ----
app.use(session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: isProd, // HTTPS only in prod
        // Frontend and backend live on different domains in production
        // (vercel.app vs onrender.com), so the cookie must be marked
        // SameSite=None to be sent on cross-site requests. Locally, both
        // run on localhost so 'lax' (the safer default) is fine.
        sameSite: isProd ? 'none' : 'lax',
        maxAge: 1000 * 60 * 60 * 2 // 2 hours
    }
}));

// ---- Routes ----
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({ success: true, message: 'Server is running' });
});

// 404 fallback
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Central error handler - services throw AppError with a statusCode,
// anything else (unexpected bugs) falls back to a generic 500.
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    if (statusCode === 500) {
        console.error('Unhandled error:', err.stack);
    }
    res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? 'Something went wrong on the server.' : err.message
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
