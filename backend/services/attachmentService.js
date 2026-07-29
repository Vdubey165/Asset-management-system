const attachmentRepository = require('../repositories/attachmentRepository');
const AppError = require('../utils/AppError');

const VALID_ENTITY_TYPES = ['Asset', 'MaintenanceRecord', 'AssetRequest'];

async function listForEntity(entityType, entityId) {
  if (!VALID_ENTITY_TYPES.includes(entityType)) {
    throw new AppError(`entityType must be one of: ${VALID_ENTITY_TYPES.join(', ')}`, 400);
  }
  return attachmentRepository.findByEntity(entityType, entityId);
}

// NOTE: this stores a fileUrl (e.g. an S3/Cloud storage link), not the raw
// file itself - actual file upload/storage is a separate concern (multer +
// a storage provider) that isn't wired up yet. Wire that up before relying
// on this in production.
async function addAttachment(data, uploadedByUserId) {
  if (!VALID_ENTITY_TYPES.includes(data.entityType)) {
    throw new AppError(`entityType must be one of: ${VALID_ENTITY_TYPES.join(', ')}`, 400);
  }
  if (!data.fileName || !data.fileUrl) {
    throw new AppError('fileName and fileUrl are required.', 400);
  }
  const attachmentId = await attachmentRepository.create({ ...data, uploadedByUserId });
  return { attachmentId, ...data };
}

async function removeAttachment(attachmentId) {
  const deleted = await attachmentRepository.deleteById(attachmentId);
  if (!deleted) throw new AppError('Attachment not found.', 404);
  return true;
}

module.exports = { listForEntity, addAttachment, removeAttachment };
