const maintenanceRepository = require('../repositories/maintenanceRepository');
const AppError = require('../utils/AppError');

async function listAll(filters) {
  return maintenanceRepository.findAll(filters);
}

async function listMine(userId) {
  return maintenanceRepository.findByReporter(userId);
}

async function reportIssue({ assetId, issueDescription }, reportedByUserId) {
  if (!assetId || !issueDescription || !issueDescription.trim()) {
    throw new AppError('assetId and issueDescription are required.', 400);
  }
  const maintenanceId = await maintenanceRepository.create({ assetId, reportedByUserId, issueDescription });
  return maintenanceRepository.findById(maintenanceId);
}

async function updateRecord(maintenanceId, fields) {
  const existing = await maintenanceRepository.findById(maintenanceId);
  if (!existing) throw new AppError('Maintenance record not found.', 404);
  await maintenanceRepository.update(maintenanceId, fields);
  return maintenanceRepository.findById(maintenanceId);
}

module.exports = { listAll, listMine, reportIssue, updateRecord };
