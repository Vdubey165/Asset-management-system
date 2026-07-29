const pool = require('../config/db');

async function findByEntity(entityType, entityId) {
  const [rows] = await pool.query(
    `SELECT at.*, u.FullName AS UploadedByName
     FROM Attachments at
     JOIN Users u ON at.UploadedByUserID = u.UserID
     WHERE at.EntityType = ? AND at.EntityID = ?
     ORDER BY at.UploadedDate DESC`,
    [entityType, entityId]
  );
  return rows;
}

async function create({ entityType, entityId, fileName, fileUrl, uploadedByUserId }) {
  const [result] = await pool.query(
    `INSERT INTO Attachments (EntityType, EntityID, FileName, FileUrl, UploadedByUserID)
     VALUES (?, ?, ?, ?, ?)`,
    [entityType, entityId, fileName, fileUrl, uploadedByUserId]
  );
  return result.insertId;
}

async function deleteById(attachmentId) {
  const [result] = await pool.query('DELETE FROM Attachments WHERE AttachmentID = ?', [attachmentId]);
  return result.affectedRows > 0;
}

module.exports = { findByEntity, create, deleteById };
