const dashboardService = require('../services/dashboardService');

async function getDashboard(req, res) {
  const { fullName, username, role, loginTime } = req.session.user;
  return res.status(200).json({
    success: true,
    message: `Welcome ${fullName}`,
    data: { fullName, username, role, loginTime }
  });
}

async function getAdminDashboard(req, res, next) {
  try {
    const data = await dashboardService.getAdminOverview();
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function getAssetManagerDashboard(req, res, next) {
  try {
    const data = await dashboardService.getAssetManagerOverview();
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function getEmployeeDashboard(req, res, next) {
  try {
    const data = await dashboardService.getEmployeeOverview(req.session.user.id);
    return res.status(200).json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard, getAdminDashboard, getAssetManagerDashboard, getEmployeeDashboard };
