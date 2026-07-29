const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/assetController');

const STATUSES = ['In Stock', 'Assigned', 'In Repair', 'Reserved', 'Retired', 'Lost', 'Disposed'];
const CONDITIONS = ['New', 'Good', 'Fair', 'Damaged'];

const createValidation = [
  body('assetTag').trim().notEmpty().withMessage('Asset tag is required').isLength({ max: 50 }),
  body('modelId').notEmpty().withMessage('Model is required').isInt().withMessage('Model must be a valid ID'),
  body('serialNumber').optional({ nullable: true }).isLength({ max: 150 }),
  body('status').optional({ nullable: true }).isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('conditionGrade').optional({ nullable: true }).isIn(CONDITIONS).withMessage(`Condition must be one of: ${CONDITIONS.join(', ')}`),
  body('purchaseCost').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Purchase cost must be a positive number'),
  body('purchaseDate').optional({ nullable: true }).isISO8601().withMessage('Purchase date must be a valid date'),
  body('warrantyExpiry').optional({ nullable: true }).isISO8601().withMessage('Warranty expiry must be a valid date')
];

const updateValidation = [
  body('AssetTag').optional().trim().notEmpty().withMessage('Asset tag cannot be empty').isLength({ max: 50 }),
  body('Status').optional({ nullable: true }).isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  body('ConditionGrade').optional({ nullable: true }).isIn(CONDITIONS).withMessage(`Condition must be one of: ${CONDITIONS.join(', ')}`),
  body('PurchaseCost').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Purchase cost must be a positive number'),
  body('PurchaseDate').optional({ nullable: true }).isISO8601().withMessage('Purchase date must be a valid date'),
  body('WarrantyExpiry').optional({ nullable: true }).isISO8601().withMessage('Warranty expiry must be a valid date')
];

// IMPORTANT: /mine must be declared before /:id, otherwise Express
// matches "mine" as an :id param and this route never gets hit.
router.get('/mine', isAuthenticated, ctrl.getMyAssets);

router.get('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getAssets);
router.get('/:id', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), ctrl.getAssetById);

router.post('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), createValidation, validate, ctrl.createAsset);
router.put('/:id', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), updateValidation, validate, ctrl.updateAsset);
router.delete('/:id', isAuthenticated, authorizeRoles('Admin'), ctrl.deleteAsset);

module.exports = router;
