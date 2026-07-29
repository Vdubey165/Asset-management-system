const requestRepository = require('../repositories/requestRepository');
const assignmentService = require('./assignmentService');
const AppError = require('../utils/AppError');

async function listAll(filters) {
  return requestRepository.findAll(filters);
}

async function listMine(userId) {
  return requestRepository.findByRequester(userId);
}

async function createRequest({ categoryId, justification }, requestedByUserId) {
  if (!categoryId) throw new AppError('categoryId is required.', 400);
  const requestId = await requestRepository.create({ requestedByUserId, categoryId, justification });
  return requestRepository.findById(requestId);
}

async function decideRequest(requestId, { status, decisionNotes }, decidedByUserId) {
  if (!['Approved', 'Rejected'].includes(status)) {
    throw new AppError('status must be "Approved" or "Rejected".', 400);
  }
  const updated = await requestRepository.decide(requestId, { status, decidedByUserId, decisionNotes });
  if (!updated) throw new AppError('Request not found or already decided.', 404);
  return requestRepository.findById(requestId);
}

/**
 * Fulfilling a request both marks it Fulfilled AND performs the actual
 * checkout of the chosen asset, so Asset Managers don't have to do two
 * separate actions that could get out of sync.
 */
async function fulfillRequest(requestId, { assetId }, fulfilledByUserId) {
  const request = await requestRepository.findById(requestId);
  if (!request) throw new AppError('Request not found.', 404);
  if (request.Status !== 'Approved') throw new AppError('Only approved requests can be fulfilled.', 409);
  if (!assetId) throw new AppError('assetId is required to fulfill a request.', 400);

  await assignmentService.checkoutAsset(
    { assetId, assignedToUserId: request.RequestedByUserID },
    fulfilledByUserId
  );
  await requestRepository.fulfill(requestId, assetId);
  return requestRepository.findById(requestId);
}

module.exports = { listAll, listMine, createRequest, decideRequest, fulfillRequest };
