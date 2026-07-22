const mysql = require('mysql2/promise');
require('dotenv').config();

// Connection pool - reused across requests instead of opening a new
// connection every time (important once asset CRUD endpoints are added).
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Quick sanity check on boot so a bad .env fails loudly instead of
// silently breaking the first request.
(async () => {
    try {
        const conn = await pool.getConnection();
        console.log('MySQL connected successfully');
        conn.release();
    } catch (err) {
        console.error('MySQL connection failed:', err.message);
    }
})();

module.exports = pool;
