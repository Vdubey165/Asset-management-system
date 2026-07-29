const attachmentService = require('../services/attachmentService');

async function getForEntity(req, res, next) {
  try {
    const data = await attachmentService.listForEntity(req.params.entityType, req.params.entityId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await attachmentService.addAttachment(req.body, req.session.user.id);
    return res.status(201).json({ success: true, message: 'Attachment added.', data });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await attachmentService.removeAttachment(req.params.id);
    return res.status(200).json({ success: true, message: 'Attachment removed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getForEntity, create, remove };
