const express = require('express');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../../backend-latest/middleware/auth');
const ctrl = require('../../backend-latest/controllers/licenseController');

// IMPORTANT: /mine before /:id, same reasoning as assetRoutes - otherwise
// Express matches "mine" as the :id param and this route never gets hit.
router.get('/mine', isAuthenticated, ctrl.getMyLicenses);

router.get('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getLicenses);
router.get('/:id', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getLicenseById);
router.post('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.createLicense);
router.put('/:id', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.updateLicense);
router.delete('/:id', isAuthenticated, authorizeRoles('Admin'), ctrl.deleteLicense);

router.post('/:id/assign', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.assignSeat);
router.put('/:id/revoke/:assignmentId', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.revokeSeat);

module.exports = router;
