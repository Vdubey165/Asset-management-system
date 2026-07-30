const express = require('express');
const cors = require('cors');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const pool = require('../backend-latest/config/db');
const authRoutes = require('../backend-latest/routes/authRoutes');
const dashboardRoutes = require('../backend-latest/routes/dashboardRoutes');
const userRoutes = require('../backend-latest/routes/userRoutes');
const catalogRoutes = require('../backend-latest/routes/catalogRoutes');
const assetRoutes = require('../backend-latest/routes/assetRoutes');
const licenseRoutes = require('./routes/licenseRoutes');
const assignmentRoutes = require('../backend-latest/routes/assignmentRoutes');
const maintenanceRoutes = require('../backend-latest/routes/maintenanceRoutes');
const requestRoutes = require('../backend-latest/routes/requestRoutes');
const attachmentRoutes = require('../backend-latest/routes/attachmentRoutes');
const auditLogRoutes = require('../backend-latest/routes/auditLogRoutes');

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
// A plain express-session with no `store` keeps sessions in process
// memory - fine for one instance, but everyone gets logged out on every
// restart/deploy, and it silently breaks the moment you run more than
// one server instance (each has its own memory, so a request handled by
// instance B won't see a session created on instance A). Backing it with
// the same MySQL database removes both problems without adding new
// infrastructure (e.g. Redis) - it auto-creates a `sessions` table on
// first boot.
const sessionStore = new MySQLStore({}, pool);

app.use(session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    store: sessionStore,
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

// Login is the one endpoint an attacker can hammer without a session -
// cap it separately from general API traffic. 10 attempts / 15 min per
// IP is generous for a real user (a few typos) but blunts brute force.
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many login attempts. Please try again in a few minutes.' }
});
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth/forgot-password', loginLimiter);

// ---- Routes ----
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/licenses', licenseRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/attachments', attachmentRoutes);
app.use('/api/audit-logs', auditLogRoutes);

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
