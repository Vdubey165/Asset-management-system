const requestService = require('../services/requestService');

async function getAll(req, res, next) {
  try {
    const data = await requestService.listAll({ status: req.query.status });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMine(req, res, next) {
  try {
    const data = await requestService.listMine(req.session.user.id);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await requestService.createRequest(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Request submitted.', data });
  } catch (err) {
    next(err);
  }
}

async function decide(req, res, next) {
  try {
    const data = await requestService.decideRequest(req.params.id, req.body, req.session.user.id);
    return res.status(200).json({ success: true, message: `Request ${data.Status.toLowerCase()}.`, data });
  } catch (err) {
    next(err);
  }
}

async function fulfill(req, res, next) {
  try {
    const data = await requestService.fulfillRequest(req.params.id, req.body, req.session.user.id);
    return res.status(200).json({ success: true, message: 'Request fulfilled.', data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getMine, create, decide, fulfill };
