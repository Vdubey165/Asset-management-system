const pool = require('../config/db');

async function findAll({ entityType, entityId, limit = 100 } = {}) {
  const clauses = [];
  const params = [];
  if (entityType) {
    clauses.push('al.EntityType = ?');
    params.push(entityType);
  }
  if (entityId) {
    clauses.push('al.EntityID = ?');
    params.push(entityId);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  params.push(Number(limit));

  const [rows] = await pool.query(
    `SELECT al.*, u.FullName AS ChangedByName
     FROM AuditLogs al
     LEFT JOIN Users u ON al.ChangedByUserID = u.UserID
     ${where}
     ORDER BY al.ChangedDate DESC
     LIMIT ?`,
    params
  );
  return rows;
}

module.exports = { findAll };
