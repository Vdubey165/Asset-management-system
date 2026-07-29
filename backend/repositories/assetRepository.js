const pool = require('../config/db');
const { runWithUserContext } = require('../utils/dbContext');

const SELECT_FIELDS = `
  a.AssetID, a.AssetTag, a.SerialNumber, a.Status, a.ConditionGrade,
  a.PurchaseDate, a.PurchaseCost, a.WarrantyExpiry, a.CustomFields, a.Notes,
  a.CreatedDate, a.UpdatedDate,
  m.ModelID, m.ModelName, m.ModelNumber,
  mf.Name AS ManufacturerName,
  c.CategoryID, c.Name AS CategoryName,
  l.LocationID, l.Name AS LocationName,
  u.UserID AS AssignedToUserID, u.FullName AS AssignedToName,
  v.VendorID, v.Name AS VendorName
`;

const BASE_JOIN = `
  FROM Assets a
  JOIN AssetModels m ON a.ModelID = m.ModelID
  JOIN Manufacturers mf ON m.ManufacturerID = mf.ManufacturerID
  JOIN AssetCategories c ON m.CategoryID = c.CategoryID
  LEFT JOIN Locations l ON a.LocationID = l.LocationID
  LEFT JOIN Users u ON a.AssignedTo = u.UserID
  LEFT JOIN Vendors v ON a.VendorID = v.VendorID
`;

/**
 * Lists assets, excluding soft-deleted rows. Supports optional filters
 * (status, categoryId, assignedTo). Pagination is opt-in: pass `page`
 * and/or `pageSize` to get back { rows, total, page, pageSize } for
 * building "1-25 of 340" controls - without a LIMIT, this endpoint
 * would return the entire table in one response, which gets slow (and
 * memory-heavy on the client) once inventory grows into the thousands.
 * Calling with no page/pageSize (as internal code like
 * dashboardService does) keeps returning a plain array, unchanged.
 */
async function findAll({ status, categoryId, assignedTo, page, pageSize } = {}) {
  const clauses = ['a.DeletedDate IS NULL'];
  const params = [];

  if (status) {
    clauses.push('a.Status = ?');
    params.push(status);
  }
  if (categoryId) {
    clauses.push('c.CategoryID = ?');
    params.push(categoryId);
  }
  if (assignedTo) {
    clauses.push('a.AssignedTo = ?');
    params.push(assignedTo);
  }
  const where = clauses.join(' AND ');

  const isPaginated = page !== undefined || pageSize !== undefined;
  if (!isPaginated) {
    const [rows] = await pool.query(
      `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE ${where} ORDER BY a.CreatedDate DESC`,
      params
    );
    return rows;
  }

  // Cap pageSize so a client can't request the whole table via ?pageSize=999999.
  const safePageSize = Math.min(Math.max(Number(pageSize) || 25, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safePageSize;

  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE ${where} ORDER BY a.CreatedDate DESC LIMIT ? OFFSET ?`,
    [...params, safePageSize, offset]
  );
  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM Assets a
     JOIN AssetModels m ON a.ModelID = m.ModelID
     JOIN AssetCategories c ON m.CategoryID = c.CategoryID
     WHERE ${where}`,
    params
  );

  return { rows, total: countRows[0].total, page: safePage, pageSize: safePageSize };
}

async function findById(assetId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE a.AssetID = ? AND a.DeletedDate IS NULL LIMIT 1`,
    [assetId]
  );
  return rows[0] || null;
}

async function findAssignedToUser(userId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_FIELDS} ${BASE_JOIN} WHERE a.AssignedTo = ? AND a.DeletedDate IS NULL ORDER BY a.UpdatedDate DESC`,
    [userId]
  );
  return rows;
}

/**
 * Creates an asset. Writes go through runWithUserContext so the
 * trg_assets_after_insert audit trigger can attribute the change to
 * the acting user (see db/schema_extended.sql).
 */
async function create(asset, actingUserId) {
  return runWithUserContext(actingUserId, async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO Assets
        (AssetTag, ModelID, SerialNumber, Status, ConditionGrade, LocationID,
         AssignedTo, VendorID, PurchaseDate, PurchaseCost, WarrantyExpiry, CustomFields, Notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        asset.assetTag, asset.modelId, asset.serialNumber || null,
        asset.status || 'In Stock', asset.conditionGrade || 'New', asset.locationId || null,
        asset.assignedTo || null, asset.vendorId || null, asset.purchaseDate || null,
        asset.purchaseCost || null, asset.warrantyExpiry || null,
        asset.customFields ? JSON.stringify(asset.customFields) : null,
        asset.notes || null
      ]
    );
    return result.insertId;
  });
}

async function update(assetId, fields, actingUserId) {
  const allowed = [
    'AssetTag', 'SerialNumber', 'Status', 'ConditionGrade', 'LocationID',
    'AssignedTo', 'VendorID', 'PurchaseDate', 'PurchaseCost', 'WarrantyExpiry',
    'CustomFields', 'Notes'
  ];
  const setClauses = [];
  const params = [];

  for (const [key, value] of Object.entries(fields)) {
    if (allowed.includes(key)) {
      setClauses.push(`${key} = ?`);
      params.push(key === 'CustomFields' && value !== null ? JSON.stringify(value) : value);
    }
  }
  if (setClauses.length === 0) return false;

  params.push(assetId);
  return runWithUserContext(actingUserId, async (conn) => {
    const [result] = await conn.query(
      `UPDATE Assets SET ${setClauses.join(', ')} WHERE AssetID = ? AND DeletedDate IS NULL`,
      params
    );
    return result.affectedRows > 0;
  });
}

/** Soft delete - never hard-delete an asset, for audit/history integrity. */
async function softDelete(assetId, actingUserId) {
  return runWithUserContext(actingUserId, async (conn) => {
    const [result] = await conn.query(
      'UPDATE Assets SET DeletedDate = NOW(), Status = ?, AssignedTo = NULL WHERE AssetID = ? AND DeletedDate IS NULL',
      ['Disposed', assetId]
    );
    return result.affectedRows > 0;
  });
}

module.exports = { findAll, findById, findAssignedToUser, create, update, softDelete };
