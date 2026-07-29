const assignmentService = require('../services/assignmentService');

async function getByAsset(req, res, next) {
  try {
    const data = await assignmentService.listByAsset(req.params.assetId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMine(req, res, next) {
  try {
    const data = await assignmentService.listMine(req.session.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function checkout(req, res, next) {
  try {
    const data = await assignmentService.checkoutAsset(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Asset checked out.', data });
  } catch (err) {
    next(err);
  }
}

async function checkin(req, res, next) {
  try {
    const data = await assignmentService.checkinAsset(req.params.id, req.body, req.session.user.id);
    return res.status(200).json({ success: true, message: 'Asset checked in.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getByAsset, getMine, checkout, checkin };
