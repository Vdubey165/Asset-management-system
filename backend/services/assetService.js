const assetRepository = require('../repositories/assetRepository');
const AppError = require('../utils/AppError');

async function listAssets(filters) {
  return assetRepository.findAll(filters);
}

async function getAssetById(assetId) {
  const asset = await assetRepository.findById(assetId);
  if (!asset) throw new AppError('Asset not found.', 404);
  return asset;
}

/** Employee view: only the assets currently assigned to them. */
async function listMyAssets(userId) {
  return assetRepository.findAssignedToUser(userId);
}

async function createAsset(data, actingUserId) {
  if (!data.assetTag || !data.assetTag.trim()) {
    throw new AppError('Asset tag is required.', 400);
  }
  if (!data.modelId) {
    throw new AppError('Asset model is required.', 400);
  }
  const assetId = await assetRepository.create(data, actingUserId);
  return assetRepository.findById(assetId);
}

async function updateAsset(assetId, fields, actingUserId) {
  await getAssetById(assetId); // 404s early if it doesn't exist
  const updated = await assetRepository.update(assetId, fields, actingUserId);
  if (!updated) throw new AppError('No valid fields to update.', 400);
  return assetRepository.findById(assetId);
}

async function deleteAsset(assetId, actingUserId) {
  await getAssetById(assetId);
  const deleted = await assetRepository.softDelete(assetId, actingUserId);
  if (!deleted) throw new AppError('Could not delete asset.', 500);
  return true;
}

module.exports = { listAssets, getAssetById, listMyAssets, createAsset, updateAsset, deleteAsset };
