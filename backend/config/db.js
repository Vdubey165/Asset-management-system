const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

// Cloud providers like Aiven sign their SSL cert with their own CA, which
// isn't in Node's default trust store. Two ways to supply that CA cert:
//   - DB_SSL_CA_PATH: path to a .pem file on disk, resolved relative to the
//                      backend folder (used for local dev)
//   - DB_SSL_CA:       the cert's raw contents, pasted directly into an env
//                      var (used on hosts like Render, where there's no
//                      cert file on disk - only env vars)
// Local MySQL doesn't need any of this - leave DB_SSL unset/false.
let sslConfig;
if (process.env.DB_SSL === 'true') {
    if (process.env.DB_SSL_CA) {
        sslConfig = { ca: process.env.DB_SSL_CA, rejectUnauthorized: true };
    } else if (process.env.DB_SSL_CA_PATH) {
        sslConfig = {
            ca: fs.readFileSync(path.join(__dirname, '..', process.env.DB_SSL_CA_PATH)),
            rejectUnauthorized: true
        };
    } else {
        sslConfig = { rejectUnauthorized: true };
    }
}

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
    queueLimit: 0,
    connectTimeout: 10000,
    ssl: sslConfig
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
