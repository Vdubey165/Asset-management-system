const assignmentRepository = require('../repositories/assignmentRepository');
const assetRepository = require('../repositories/assetRepository');
const AppError = require('../utils/AppError');

async function listByAsset(assetId) {
  return assignmentRepository.findByAsset(assetId);
}

async function listMine(userId) {
  return assignmentRepository.findByUser(userId);
}

async function checkoutAsset({ assetId, assignedToUserId, dueDate, notes }, assignedByUserId) {
  if (!assetId || !assignedToUserId) {
    throw new AppError('assetId and assignedToUserId are required.', 400);
  }
  const asset = await assetRepository.findById(assetId);
  if (!asset) throw new AppError('Asset not found.', 404);
  if (asset.Status !== 'In Stock') {
    throw new AppError(`Asset is currently "${asset.Status}" and can't be checked out.`, 409);
  }

  const assignmentId = await assignmentRepository.checkout({
    assetId, assignedToUserId, assignedByUserId, dueDate, notes
  });
  return assignmentRepository.findById(assignmentId);
}

async function checkinAsset(assignmentId, { returnCondition, notes }, actingUserId) {
  const assetId = await assignmentRepository.checkin(assignmentId, { returnCondition, notes }, actingUserId);
  if (!assetId) throw new AppError('Assignment not found.', 404);
  return assignmentRepository.findById(assignmentId);
}

module.exports = { listByAsset, listMine, checkoutAsset, checkinAsset };
