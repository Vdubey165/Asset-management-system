const pool = require('../config/db');

/**
 * Finds a user by username OR email - whichever the person typed
 * into the login form's single "identifier" field.
 */
async function findByIdentifier(identifier) {
  const [rows] = await pool.query(
    `SELECT UserID, FullName, Username, Email, Password, Role, Status
     FROM Users
     WHERE Username = ? OR Email = ?
     LIMIT 1`,
    [identifier, identifier]
  );
  return rows[0] || null;
}

async function findAll() {
  const [rows] = await pool.query(
    `SELECT UserID, FullName, Username, Email, Role, Status, CreatedDate
     FROM Users
     ORDER BY CreatedDate DESC`
  );
  return rows;
}

async function findById(userId) {
  const [rows] = await pool.query(
    `SELECT UserID, FullName, Username, Email, Role, Status, CreatedDate
     FROM Users WHERE UserID = ? LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

module.exports = { findByIdentifier, findAll, findById };
