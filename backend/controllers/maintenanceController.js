const maintenanceService = require('../services/maintenanceService');

async function getAll(req, res, next) {
  try {
    const data = await maintenanceService.listAll({ status: req.query.status });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMine(req, res, next) {
  try {
    const data = await maintenanceService.listMine(req.session.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function reportIssue(req, res, next) {
  try {
    const data = await maintenanceService.reportIssue(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Issue reported.', data });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = await maintenanceService.updateRecord(req.params.id, req.body);
    return res.status(200).json({ success: true, message: 'Maintenance record updated.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getMine, reportIssue, update };
