const express = require('express');
const cors = require('cors');
const session = require('express-session');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

// ---- Core middleware ----
app.use(express.json());
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true   // required so the session cookie is sent from React
}));

// ---- Session config ----
app.use(session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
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
    console.log(`Server running on http://localhost:${PORT}`);
});
