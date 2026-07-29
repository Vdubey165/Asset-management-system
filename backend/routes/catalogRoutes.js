const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const ctrl = require('../controllers/catalogController');

const nameValidation = [body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 })];
const modelValidation = [
  body('manufacturerId').notEmpty().withMessage('manufacturerId is required').isInt(),
  body('categoryId').notEmpty().withMessage('categoryId is required').isInt(),
  body('modelName').trim().notEmpty().withMessage('modelName is required').isLength({ max: 150 })
];

// Reference data - any logged-in role can read it (e.g. Employees need
// Categories to file an AssetRequest). Only Admin can create new entries.
router.get('/departments', isAuthenticated, ctrl.getDepartments);
router.post('/departments', isAuthenticated, authorizeRoles('Admin'), nameValidation, validate, ctrl.createDepartment);

router.get('/locations', isAuthenticated, ctrl.getLocations);
router.post('/locations', isAuthenticated, authorizeRoles('Admin'), nameValidation, validate, ctrl.createLocation);

router.get('/manufacturers', isAuthenticated, ctrl.getManufacturers);
router.post('/manufacturers', isAuthenticated, authorizeRoles('Admin'), nameValidation, validate, ctrl.createManufacturer);

router.get('/vendors', isAuthenticated, ctrl.getVendors);
router.post('/vendors', isAuthenticated, authorizeRoles('Admin'), nameValidation, validate, ctrl.createVendor);

router.get('/categories', isAuthenticated, ctrl.getCategories);
router.post('/categories', isAuthenticated, authorizeRoles('Admin'), nameValidation, validate, ctrl.createCategory);

router.get('/models', isAuthenticated, ctrl.getModels);
router.post('/models', isAuthenticated, authorizeRoles('Admin'), modelValidation, validate, ctrl.createModel);

module.exports = router;
