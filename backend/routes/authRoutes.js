const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const validate = require('../middleware/validate');
const { isAuthenticated } = require('../middleware/auth');
const {
    login, logout, getCurrentUser, changePassword, forgotPassword, resetPassword
} = require('../controllers/authController');

// Validation rules for login input
const loginValidation = [
    body('identifier').trim().notEmpty().withMessage('Username or Email is required'),
    body('password').notEmpty().withMessage('Password is required')
];

const changePasswordValidation = [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
];

const forgotPasswordValidation = [
    body('email').trim().isEmail().withMessage('A valid email is required')
];

const resetPasswordValidation = [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
];

router.post('/login', loginValidation, validate, login);
router.post('/logout', logout);
router.get('/me', getCurrentUser);

router.put('/change-password', isAuthenticated, changePasswordValidation, validate, changePassword);
router.post('/forgot-password', forgotPasswordValidation, validate, forgotPassword);
router.post('/reset-password', resetPasswordValidation, validate, resetPassword);

module.exports = router;
