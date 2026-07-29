const express = require('express');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const ctrl = require('../controllers/attachmentController');

router.get('/:entityType/:entityId', isAuthenticated, ctrl.getForEntity);
router.post('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.create);
router.delete('/:id', isAuthenticated, authorizeRoles('Admin'), ctrl.remove);

module.exports = router;
