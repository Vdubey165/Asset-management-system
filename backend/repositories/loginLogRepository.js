const pool = require('../config/db');

/**
 * Writes one row per login attempt, success or failure.
 * Never throws - a broken audit log should never take the login flow down with it.
 */
async function record({ userId, username, ip, browser, status }) {
  try {
    await pool.query(
      `INSERT INTO LoginLogs (UserID, Username, IPAddress, Browser, LoginStatus)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, username, ip, browser, status]
    );
  } catch (err) {
    console.error('Failed to write login log:', err.message);
  }
}

async function findRecent(limit = 20) {
  const [rows] = await pool.query(
    `SELECT LogID, Username, LoginTime, IPAddress, Browser, LoginStatus
     FROM LoginLogs
     ORDER BY LoginTime DESC
     LIMIT ?`,
    [limit]
  );
  return rows;
}

module.exports = { record, findRecent };
