const licenseRepository = require('../repositories/licenseRepository');
const { runWithUserContext } = require('../../backend-latest/utils/dbContext');
const AppError = require('../../backend-latest/utils/AppError');

async function listLicenses() {
  return licenseRepository.findAll();
}

async function getLicense(licenseId) {
  const license = await licenseRepository.findById(licenseId);
  if (!license) throw new AppError('License not found.', 404);
  const assignments = await licenseRepository.findAssignmentsByLicense(licenseId);
  return { ...license, assignments };
}

async function createLicense(data, actingUserId) {
  if (!data.productName || !data.productName.trim()) {
    throw new AppError('Product name is required.', 400);
  }
  if (data.totalSeats && Number(data.totalSeats) < 1) {
    throw new AppError('Total seats must be at least 1.', 400);
  }
  const licenseId = await runWithUserContext(actingUserId, (conn) => licenseRepository.create(data, conn));
  return licenseRepository.findById(licenseId);
}

async function updateLicense(licenseId, fields, actingUserId) {
  const existing = await licenseRepository.findById(licenseId);
  if (!existing) throw new AppError('License not found.', 404);

  // Don't let TotalSeats drop below how many are currently assigned -
  // that would silently leave more people "using" a seat than exist.
  if (fields.TotalSeats !== undefined && Number(fields.TotalSeats) < existing.SeatsUsed) {
    throw new AppError(
      `Can't reduce seats below ${existing.SeatsUsed} - that many are currently assigned. Revoke some first.`,
      409
    );
  }

  const updated = await runWithUserContext(actingUserId, (conn) => licenseRepository.update(licenseId, fields, conn));
  if (!updated) throw new AppError('Nothing to update.', 400);
  return licenseRepository.findById(licenseId);
}

async function deleteLicense(licenseId, actingUserId) {
  const existing = await licenseRepository.findById(licenseId);
  if (!existing) throw new AppError('License not found.', 404);
  if (existing.SeatsUsed > 0) {
    throw new AppError('Revoke all assigned seats before deleting this license.', 409);
  }
  await runWithUserContext(actingUserId, (conn) => licenseRepository.softDelete(licenseId, conn));
  return true;
}

async function assignSeat(licenseId, userId, assignedByUserId) {
  const license = await licenseRepository.findById(licenseId);
  if (!license) throw new AppError('License not found.', 404);

  if (license.SeatsUsed >= license.TotalSeats) {
    throw new AppError(`No seats available - all ${license.TotalSeats} are in use.`, 409);
  }

  await runWithUserContext(assignedByUserId, (conn) => licenseRepository.assignSeat(licenseId, userId, assignedByUserId, conn));
  return licenseRepository.findAssignmentsByLicense(licenseId);
}

async function revokeSeat(licenseAssignmentId, actingUserId) {
  const revoked = await runWithUserContext(actingUserId, (conn) => licenseRepository.revokeSeat(licenseAssignmentId, conn));
  if (!revoked) throw new AppError('Assignment not found or already revoked.', 404);
  return true;
}

async function getMyLicenses(userId) {
  return licenseRepository.findMyLicenses(userId);
}

module.exports = {
  listLicenses, getLicense, createLicense, updateLicense, deleteLicense,
  assignSeat, revokeSeat, getMyLicenses
};
