const auditLogService = require('../services/auditLogService');

async function getLogs(req, res, next) {
  try {
    const { entityType, entityId, limit } = req.query;
    const data = await auditLogService.listLogs({ entityType, entityId, limit });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLogs };
