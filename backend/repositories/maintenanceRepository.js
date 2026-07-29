const pool = require('../config/db');

const SELECT_FIELDS = `
  mr.MaintenanceID, mr.AssetID, a.AssetTag,
  mr.ReportedByUserID, u1.FullName AS ReportedByName,
  mr.AssignedToUserID, u2.FullName AS AssignedToName,
  mr.VendorID, v.Name AS VendorName,
  mr.IssueDescription, mr.Status, mr.Cost, mr.StartDate, mr.CompletedDate,
  mr.Notes, mr.CreatedDate, mr.UpdatedDate
`;
const BASE_JOIN = `
  FROM MaintenanceRecords mr
  JOIN Assets a ON mr.AssetID = a.AssetID
  JOIN Users u1 ON mr.ReportedByUserID = u1.UserID
  LEFT JOIN Users u2 ON mr.AssignedToUserID = u2.UserID
  LEFT JOIN Vendors v ON mr.VendorID = v.VendorID
`;

async function findAll({ status } = {}) {
  const clauses = [];
  const params = [];
  if (status) {
    clauses.push('mr.Status = ?');
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} ${where} ORDER BY mr.CreatedDate DESC`,
    params
  );
  return rows;
}

async function findByReporter(userId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE mr.ReportedByUserID = ? ORDER BY mr.CreatedDate DESC`,
    [userId]
  );
  return rows;
}

async function findById(maintenanceId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE mr.MaintenanceID = ? LIMIT 1`,
    [maintenanceId]
  );
  return rows[0] || null;
}

async function create({ assetId, reportedByUserId, issueDescription }) {
  const [result] = await pool.query(
    `INSERT INTO MaintenanceRecords (AssetID, ReportedByUserID, IssueDescription)
     VALUES (?, ?, ?)`,
    [assetId, reportedByUserId, issueDescription]
  );
  // Reflect the open ticket on the asset itself so it stops showing as available.
  await pool.query(`UPDATE Assets SET Status = 'In Repair' WHERE AssetID = ? AND Status != 'Retired'`, [assetId]);
  return result.insertId;
}

async function update(maintenanceId, fields) {
  const allowed = ['AssignedToUserID', 'VendorID', 'Status', 'Cost', 'StartDate', 'CompletedDate', 'Notes'];
  const setClauses = [];
  const params = [];
  for (const [key, value] of Object.entries(fields)) {
    if (allowed.includes(key)) {
      setClauses.push(`${key} = ?`);
      params.push(value);
    }
  }
  if (setClauses.length === 0) return false;
  params.push(maintenanceId);

  const [result] = await pool.query(
    `UPDATE MaintenanceRecords SET ${setClauses.join(', ')} WHERE MaintenanceID = ?`,
    params
  );

  // Completing/cancelling a ticket frees the asset back to In Stock,
  // unless it's currently checked out to someone (rare, but be safe).
  if (fields.Status === 'Completed' || fields.Status === 'Cancelled') {
    const record = await findById(maintenanceId);
    if (record) {
      await pool.query(
        `UPDATE Assets SET Status = 'In Stock' WHERE AssetID = ? AND Status = 'In Repair'`,
        [record.AssetID]
      );
    }
  }

  return result.affectedRows > 0;
}

module.exports = { findAll, findByReporter, findById, create, update };
