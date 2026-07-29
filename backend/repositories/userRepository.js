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

/** True if the username or email is already taken - checked before insert to give a clean 409 instead of a raw duplicate-key SQL error. */
async function existsByUsernameOrEmail(username, email) {
  const [rows] = await pool.query(
    `SELECT UserID FROM Users WHERE Username = ? OR Email = ? LIMIT 1`,
    [username, email]
  );
  return rows.length > 0;
}

async function create({ fullName, username, email, hashedPassword, role }) {
  const [result] = await pool.query(
    `INSERT INTO Users (FullName, Username, Email, Password, Role, Status)
     VALUES (?, ?, ?, ?, ?, 'Active')`,
    [fullName, username, email, hashedPassword, role]
  );
  return result.insertId;
}

/** Deactivating (not deleting) a user keeps their history - assignments, requests, audit trail - intact. */
async function setStatus(userId, status) {
  const [result] = await pool.query(
    `UPDATE Users SET Status = ? WHERE UserID = ?`,
    [status, userId]
  );
  return result.affectedRows > 0;
}

async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT UserID, FullName, Username, Email, Role, Status FROM Users WHERE Email = ? LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function updatePassword(userId, hashedPassword) {
  const [result] = await pool.query(
    `UPDATE Users SET Password = ?, ResetPasswordToken = NULL, ResetPasswordExpires = NULL WHERE UserID = ?`,
    [hashedPassword, userId]
  );
  return result.affectedRows > 0;
}

async function getPasswordHash(userId) {
  const [rows] = await pool.query(`SELECT Password FROM Users WHERE UserID = ? LIMIT 1`, [userId]);
  return rows[0]?.Password || null;
}

async function setResetToken(userId, token, expiresAt) {
  await pool.query(
    `UPDATE Users SET ResetPasswordToken = ?, ResetPasswordExpires = ? WHERE UserID = ?`,
    [token, expiresAt, userId]
  );
}

/** Only returns the user if the token matches AND hasn't expired - both checked in SQL so an expired token can't slip through. */
async function findByValidResetToken(token) {
  const [rows] = await pool.query(
    `SELECT UserID, FullName, Username, Email, Role
     FROM Users
     WHERE ResetPasswordToken = ? AND ResetPasswordExpires > NOW()
     LIMIT 1`,
    [token]
  );
  return rows[0] || null;
}

module.exports = {
  findByIdentifier, findAll, findById, existsByUsernameOrEmail, create, setStatus,
  findByEmail, updatePassword, getPasswordHash, setResetToken, findByValidResetToken
};
