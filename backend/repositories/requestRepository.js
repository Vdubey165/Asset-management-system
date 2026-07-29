const pool = require('../config/db');

const SELECT_FIELDS = `
  r.RequestID, r.RequestedByUserID, u1.FullName AS RequestedByName,
  r.CategoryID, c.Name AS CategoryName,
  r.Justification, r.Status,
  r.DecidedByUserID, u2.FullName AS DecidedByName, r.DecisionNotes,
  r.FulfilledAssetID, a.AssetTag AS FulfilledAssetTag,
  r.RequestedDate, r.DecisionDate
`;
const BASE_JOIN = `
  FROM AssetRequests r
  JOIN Users u1 ON r.RequestedByUserID = u1.UserID
  JOIN AssetCategories c ON r.CategoryID = c.CategoryID
  LEFT JOIN Users u2 ON r.DecidedByUserID = u2.UserID
  LEFT JOIN Assets a ON r.FulfilledAssetID = a.AssetID
`;

async function findAll({ status } = {}) {
  const clauses = [];
  const params = [];
  if (status) {
    clauses.push('r.Status = ?');
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} ${where} ORDER BY r.RequestedDate DESC`,
    params
  );
  return rows;
}

async function findByRequester(userId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE r.RequestedByUserID = ? ORDER BY r.RequestedDate DESC`,
    [userId]
  );
  return rows;
}

async function findById(requestId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE r.RequestID = ? LIMIT 1`,
    [requestId]
  );
  return rows[0] || null;
}

async function create({ requestedByUserId, categoryId, justification }) {
  const [result] = await pool.query(
    `INSERT INTO AssetRequests (RequestedByUserID, CategoryID, Justification) VALUES (?, ?, ?)`,
    [requestedByUserId, categoryId, justification || null]
  );
  return result.insertId;
}

/** Approve or reject - does not attach an asset yet, that's a separate fulfill step. */
async function decide(requestId, { status, decidedByUserId, decisionNotes }) {
  const [result] = await pool.query(
    `UPDATE AssetRequests
     SET Status = ?, DecidedByUserID = ?, DecisionNotes = ?, DecisionDate = NOW()
     WHERE RequestID = ? AND Status = 'Pending'`,
    [status, decidedByUserId, decisionNotes || null, requestId]
  );
  return result.affectedRows > 0;
}

async function fulfill(requestId, assetId) {
  const [result] = await pool.query(
    `UPDATE AssetRequests SET Status = 'Fulfilled', FulfilledAssetID = ? WHERE RequestID = ? AND Status = 'Approved'`,
    [assetId, requestId]
  );
  return result.affectedRows > 0;
}

module.exports = { findAll, findByRequester, findById, create, decide, fulfill };
