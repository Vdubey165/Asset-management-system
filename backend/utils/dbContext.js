const pool = require('../config/db');

/**
 * Runs `queryFn` on a single dedicated connection with @current_user_id
 * set for that connection's session - required because the audit
 * triggers (see db/schema_extended.sql) read @current_user_id to know
 * who made a change. A plain pool.query() call can't guarantee the
 * SET and the actual write land on the same pooled connection, so
 * writes to audited tables (Assets, AssetAssignments, Users) should
 * go through this helper instead of the shared pool directly.
 *
 * Usage:
 *   const result = await runWithUserContext(userId, async (conn) => {
 *     const [rows] = await conn.query('UPDATE Assets SET Status = ? WHERE AssetID = ?', [...]);
 *     return rows;
 *   });
 */
async function runWithUserContext(userId, queryFn) {
  const conn = await pool.getConnection();
  try {
    await conn.query('SET @current_user_id = ?', [userId || null]);
    return await queryFn(conn);
  } finally {
    conn.release();
  }
}

module.exports = { runWithUserContext };
