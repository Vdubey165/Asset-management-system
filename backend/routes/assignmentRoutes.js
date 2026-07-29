const express = require('express');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const ctrl = require('../controllers/assignmentController');

router.get('/mine', isAuthenticated, ctrl.getMine);
router.get('/asset/:assetId', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getByAsset);

router.post('/checkout', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.checkout);
router.put('/:id/checkin', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.checkin);

module.exports = router;
