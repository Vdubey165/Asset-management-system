const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { isAuthenticated, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { getUsers, createUser, updateUserStatus, resetPassword } = require('../controllers/userController');

const createValidation = [
  body('fullName').trim().notEmpty().withMessage('Full name is required').isLength({ max: 150 }),
  body('username').trim().notEmpty().withMessage('Username is required').isLength({ min: 3, max: 50 }),
  body('email').trim().isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['Admin', 'Asset Manager', 'Employee']).withMessage('Role must be Admin, Asset Manager, or Employee')
];

const statusValidation = [
  body('status').isIn(['Active', 'Inactive']).withMessage('Status must be Active or Inactive')
];

router.get('/', isAuthenticated, authorizeRoles('Admin', 'Asset Manager'), getUsers);
router.post('/', isAuthenticated, authorizeRoles('Admin'), createValidation, validate, createUser);
router.put('/:id/status', isAuthenticated, authorizeRoles('Admin'), statusValidation, validate, updateUserStatus);
router.put('/:id/reset-password', isAuthenticated, authorizeRoles('Admin'), resetPassword);

module.exports = router;
