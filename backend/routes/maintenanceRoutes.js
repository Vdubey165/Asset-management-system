const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/maintenanceController');

const STATUSES = ['Open', 'In Progress', 'Completed', 'Cancelled'];

const reportValidation = [
  body('assetId').notEmpty().withMessage('assetId is required').isInt().withMessage('assetId must be a valid ID'),
  body('issueDescription').trim().notEmpty().withMessage('Please describe the issue').isLength({ max: 2000 })
];

const updateValidation = [
  body('Status').optional({ nullable: true }).isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('Cost').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Cost must be a positive number'),
  body('AssignedToUserID').optional({ nullable: true }).isInt().withMessage('AssignedToUserID must be a valid ID'),
  body('VendorID').optional({ nullable: true }).isInt().withMessage('VendorID must be a valid ID')
];

// Any logged-in user can report a broken/faulty asset.
router.post('/', isAuthenticated, reportValidation, validate, ctrl.reportIssue);
router.get('/mine', isAuthenticated, ctrl.getMine);

router.get('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getAll);
router.put('/:id', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), updateValidation, validate, ctrl.update);

module.exports = router;
