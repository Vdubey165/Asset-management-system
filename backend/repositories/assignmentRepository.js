const pool = require('../config/db');
const { runWithUserContext } = require('../utils/dbContext');

const SELECT_FIELDS = `
  ai.AssignmentID, ai.AssetID, a.AssetTag,
  ai.AssignedToUserID, u1.FullName AS AssignedToName,
  ai.AssignedByUserID, u2.FullName AS AssignedByName,
  ai.AssignedDate, ai.DueDate, ai.ReturnedDate, ai.ReturnCondition, ai.Notes
`;
const BASE_JOIN = `
  FROM AssetAssignments ai
  JOIN Assets a ON ai.AssetID = a.AssetID
  JOIN Users u1 ON ai.AssignedToUserID = u1.UserID
  JOIN Users u2 ON ai.AssignedByUserID = u2.UserID
`;

async function findByAsset(assetId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE ai.AssetID = ? ORDER BY ai.AssignedDate DESC`,
    [assetId]
  );
  return rows;
}

async function findByUser(userId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE ai.AssignedToUserID = ? ORDER BY ai.AssignedDate DESC`,
    [userId]
  );
  return rows;
}

async function findById(assignmentId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE ai.AssignmentID = ? LIMIT 1`,
    [assignmentId]
  );
  return rows[0] || null;
}

/**
 * Checkout: creates the assignment record AND updates Assets.Status /
 * Assets.AssignedTo in one transaction, so the two can't drift apart.
 * Both writes happen on the same connection so the @current_user_id
 * set for the audit triggers applies to both.
 */
async function checkout({ assetId, assignedToUserId, assignedByUserId, dueDate, notes }) {
  return runWithUserContext(assignedByUserId, async (conn) => {
    await conn.beginTransaction();
    try {
      const [result] = await conn.query(
        `INSERT INTO AssetAssignments (AssetID, AssignedToUserID, AssignedByUserID, DueDate, Notes)
         VALUES (?, ?, ?, ?, ?)`,
        [assetId, assignedToUserId, assignedByUserId, dueDate || null, notes || null]
      );
      await conn.query(
        `UPDATE Assets SET Status = 'Assigned', AssignedTo = ? WHERE AssetID = ?`,
        [assignedToUserId, assetId]
      );
      await conn.commit();
      return result.insertId;
    } catch (err) {
      await conn.rollback();
      throw err;
    }
  });
}

/** Checkin/return: closes the assignment row and frees up the asset. */
async function checkin(assignmentId, { returnCondition, notes }, actingUserId) {
  return runWithUserContext(actingUserId, async (conn) => {
    await conn.beginTransaction();
    try {
      const [rows] = await conn.query('SELECT AssetID FROM AssetAssignments WHERE AssignmentID = ?', [assignmentId]);
      if (rows.length === 0) {
        await conn.rollback();
        return null;
      }
      const { AssetID } = rows[0];

      await conn.query(
        `UPDATE AssetAssignments SET ReturnedDate = NOW(), ReturnCondition = ?, Notes = COALESCE(?, Notes)
         WHERE AssignmentID = ?`,
        [returnCondition || null, notes || null, assignmentId]
      );
      await conn.query(
        `UPDATE Assets SET Status = ?, AssignedTo = NULL,
         ConditionGrade = COALESCE(?, ConditionGrade) WHERE AssetID = ?`,
        [
          returnCondition === 'Lost' ? 'Lost' : 'In Stock',
          returnCondition === 'Lost' ? null : returnCondition,
          AssetID
        ]
      );
      await conn.commit();
      return AssetID;
    } catch (err) {
      await conn.rollback();
      throw err;
    }
  });
}

module.exports = { findByAsset, findByUser, findById, checkout, checkin };
