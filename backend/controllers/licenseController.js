const licenseService = require('../services/licenseService');

async function getLicenses(req, res, next) {
  try {
    const data = await licenseService.listLicenses();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getLicenseById(req, res, next) {
  try {
    const data = await licenseService.getLicense(req.params.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMyLicenses(req, res, next) {
  try {
    const data = await licenseService.getMyLicenses(req.session.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createLicense(req, res, next) {
  try {
    const data = await licenseService.createLicense(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'License added.', data });
  } catch (err) {
    next(err);
  }
}

async function updateLicense(req, res, next) {
  try {
    const data = await licenseService.updateLicense(req.params.id, req.body, req.session.user.id);
    return res.status(200).json({ success: true, message: 'License updated.', data });
  } catch (err) {
    next(err);
  }
}

async function deleteLicense(req, res, next) {
  try {
    await licenseService.deleteLicense(req.params.id, req.session.user.id);
    return res.status(200).json({ success: true, message: 'License deleted.' });
  } catch (err) {
    next(err);
  }
}

async function assignSeat(req, res, next) {
  try {
    const data = await licenseService.assignSeat(req.params.id, req.body.userId, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Seat assigned.', data });
  } catch (err) {
    next(err);
  }
}

async function revokeSeat(req, res, next) {
  try {
    await licenseService.revokeSeat(req.params.assignmentId, req.session.user.id);
    return res.status(200).json({ success: true, message: 'Seat revoked.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLicenses, getLicenseById, getMyLicenses, createLicense, updateLicense, deleteLicense, assignSeat, revokeSeat };
