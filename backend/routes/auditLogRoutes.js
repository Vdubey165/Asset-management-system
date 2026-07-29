const express = require('express');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const ctrl = require('../controllers/auditLogController');

// Admin-only: full change history across the system.
router.get('/', isAuthenticated, authorizeRoles('Admin'), ctrl.getLogs);

module.exports = router;
