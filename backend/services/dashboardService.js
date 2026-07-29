const userRepository = require('../repositories/userRepository');
const loginLogRepository = require('../repositories/loginLogRepository');
const assetRepository = require('../repositories/assetRepository');
const maintenanceRepository = require('../repositories/maintenanceRepository');
const requestRepository = require('../repositories/requestRepository');

async function getAdminOverview() {
  const [users, recentLogs] = await Promise.all([
    userRepository.findAll(),
    loginLogRepository.findRecent(20)
  ]);
  return { users, recentLogs };
}

async function getAssetManagerOverview() {
  const [allAssets, openMaintenance, pendingRequests] = await Promise.all([
    assetRepository.findAll(),
    maintenanceRepository.findAll({ status: 'Open' }),
    requestRepository.findAll({ status: 'Pending' })
  ]);

  const statusCounts = allAssets.reduce((acc, asset) => {
    acc[asset.Status] = (acc[asset.Status] || 0) + 1;
    return acc;
  }, {});

  return {
    totalAssets: allAssets.length,
    statusCounts,
    openMaintenance,
    pendingRequests
  };
}

async function getEmployeeOverview(userId) {
  const [myAssets, myMaintenance, myRequests] = await Promise.all([
    assetRepository.findAssignedToUser(userId),
    maintenanceRepository.findByReporter(userId),
    requestRepository.findByRequester(userId)
  ]);
  return { myAssets, myMaintenance, myRequests };
}

module.exports = { getAdminOverview, getAssetManagerOverview, getEmployeeOverview };
