const userRepository = require('../repositories/userRepository');
const loginLogRepository = require('../repositories/loginLogRepository');

async function getAdminOverview() {
  const [users, recentLogs] = await Promise.all([
    userRepository.findAll(),
    loginLogRepository.findRecent(20)
  ]);
  return { users, recentLogs };
}

async function getAssetManagerOverview() {
  // Placeholder until the Assets table exists - keeps the same
  // shape services/controllers already expect, so wiring it up
  // later is a one-line change here, not a new endpoint.
  return {
    message: 'Asset Manager dashboard - asset data will populate once the Assets module is built.'
  };
}

async function getEmployeeOverview() {
  return {
    message: 'Employee dashboard - your assigned assets will appear here once the Assets module is built.'
  };
}

module.exports = { getAdminOverview, getAssetManagerOverview, getEmployeeOverview };
