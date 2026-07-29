const auditLogRepository = require('../repositories/auditLogRepository');

async function listLogs(filters) {
  return auditLogRepository.findAll(filters);
}

module.exports = { listLogs };
