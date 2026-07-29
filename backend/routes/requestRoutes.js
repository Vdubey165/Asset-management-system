const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/requestController');

const createValidation = [
  body('categoryId').notEmpty().withMessage('categoryId is required').isInt().withMessage('categoryId must be a valid ID'),
  body('justification').optional({ nullable: true }).isLength({ max: 1000 })
];

const decisionValidation = [
  body('status').isIn(['Approved', 'Rejected']).withMessage('status must be "Approved" or "Rejected"'),
  body('decisionNotes').optional({ nullable: true }).isLength({ max: 1000 })
];

const fulfillValidation = [
  body('assetId').notEmpty().withMessage('assetId is required').isInt().withMessage('assetId must be a valid ID')
];

router.post('/', isAuthenticated, createValidation, validate, ctrl.create);
router.get('/mine', isAuthenticated, ctrl.getMine);

router.get('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getAll);
router.put('/:id/decision', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), decisionValidation, validate, ctrl.decide);
router.put('/:id/fulfill', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), fulfillValidation, validate, ctrl.fulfill);

module.exports = router;
