const express = require('express');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const {
    getDashboard,
    getAdminDashboard,
    getAssetManagerDashboard,
    getEmployeeDashboard
} = require('../controllers/dashboardController');

// Every logged-in user, regardless of role, can hit this
router.get('/', isAuthenticated, getDashboard);

// Role-specific endpoints
router.get('/admin', isAuthenticated, authorizeRoles('Admin'), getAdminDashboard);
router.get('/asset-manager', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), getAssetManagerDashboard);
router.get('/employee', isAuthenticated, authorizeRoles('Admin', 'Asset Manager', 'Employee'), getEmployeeDashboard);

module.exports = router;
