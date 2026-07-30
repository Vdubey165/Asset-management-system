const pool = require('../../backend-latest/config/db');

const SELECT_FIELDS = `
  l.LicenseID, l.ProductName, l.VendorID, v.Name AS VendorName,
  l.TotalSeats, l.PurchaseDate, l.ExpiryDate, l.Cost, l.Notes,
  l.CreatedDate, l.UpdatedDate,
  (SELECT COUNT(*) FROM LicenseAssignments la WHERE la.LicenseID = l.LicenseID AND la.RevokedDate IS NULL) AS SeatsUsed
`;
const BASE_JOIN = `
  FROM SoftwareLicenses l
  LEFT JOIN Vendors v ON l.VendorID = v.VendorID
`;

async function findAll() {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE l.DeletedDate IS NULL ORDER BY l.ProductName`
  );
  return rows;
}

async function findById(licenseId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE l.LicenseID = ? AND l.DeletedDate IS NULL LIMIT 1`,
    [licenseId]
  );
  return rows[0] || null;
}

async function create({ productName, vendorId, totalSeats, purchaseDate, expiryDate, cost, notes }, conn = pool) {
  const [result] = await conn.query(
    `INSERT INTO SoftwareLicenses (ProductName, VendorID, TotalSeats, PurchaseDate, ExpiryDate, Cost, Notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [productName, vendorId || null, totalSeats || 1, purchaseDate || null, expiryDate || null, cost || null, notes || null]
  );
  return result.insertId;
}

const UPDATABLE_FIELDS = ['ProductName', 'VendorID', 'TotalSeats', 'PurchaseDate', 'ExpiryDate', 'Cost', 'Notes'];

async function update(licenseId, fields, conn = pool) {
  const entries = Object.entries(fields).filter(([k]) => UPDATABLE_FIELDS.includes(k));
  if (entries.length === 0) return false;
  const setClause = entries.map(([k]) => `${k} = ?`).join(', ');
  const values = entries.map(([, v]) => v);
  const [result] = await conn.query(
    `UPDATE SoftwareLicenses SET ${setClause} WHERE LicenseID = ?`,
    [...values, licenseId]
  );
  return result.affectedRows > 0;
}

async function softDelete(licenseId, conn = pool) {
  const [result] = await conn.query(
    `UPDATE SoftwareLicenses SET DeletedDate = NOW() WHERE LicenseID = ? AND DeletedDate IS NULL`,
    [licenseId]
  );
  return result.affectedRows > 0;
}

async function countActiveSeats(licenseId, conn = pool) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS used FROM LicenseAssignments WHERE LicenseID = ? AND RevokedDate IS NULL`,
    [licenseId]
  );
  return rows[0].used;
}

async function assignSeat(licenseId, userId, assignedByUserId, conn = pool) {
  const [result] = await conn.query(
    `INSERT INTO LicenseAssignments (LicenseID, UserID, AssignedByUserID) VALUES (?, ?, ?)`,
    [licenseId, userId, assignedByUserId]
  );
  return result.insertId;
}

async function revokeSeat(licenseAssignmentId, conn = pool) {
  const [result] = await conn.query(
    `UPDATE LicenseAssignments SET RevokedDate = NOW() WHERE LicenseAssignmentID = ? AND RevokedDate IS NULL`,
    [licenseAssignmentId]
  );
  return result.affectedRows > 0;
}

async function findAssignmentsByLicense(licenseId) {
  const [rows] = await pool.query(
    `SELECT la.LicenseAssignmentID, la.UserID, u.FullName AS UserName, la.AssignedDate, la.RevokedDate
     FROM LicenseAssignments la
     JOIN Users u ON la.UserID = u.UserID
     WHERE la.LicenseID = ?
     ORDER BY la.RevokedDate IS NULL DESC, la.AssignedDate DESC`,
    [licenseId]
  );
  return rows;
}

async function findMyLicenses(userId) {
  const [rows] = await pool.query(
    `SELECT la.LicenseAssignmentID, l.LicenseID, l.ProductName, v.Name AS VendorName,
            l.ExpiryDate, la.AssignedDate, la.RevokedDate
     FROM LicenseAssignments la
     JOIN SoftwareLicenses l ON la.LicenseID = l.LicenseID
     LEFT JOIN Vendors v ON l.VendorID = v.VendorID
     WHERE la.UserID = ? AND la.RevokedDate IS NULL AND l.DeletedDate IS NULL
     ORDER BY la.AssignedDate DESC`,
    [userId]
  );
  return rows;
}

module.exports = {
  findAll, findById, create, update, softDelete,
  countActiveSeats, assignSeat, revokeSeat,
  findAssignmentsByLicense, findMyLicenses
};
