const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const { login, logout, getCurrentUser } = require('../controllers/authController');

// Validation rules for login input
const loginValidation = [
    body('identifier').trim().notEmpty().withMessage('Username or Email is required'),
    body('password').notEmpty().withMessage('Password is required')
];

function validate(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }
    next();
}

router.post('/login', loginValidation, validate, login);
router.post('/logout', logout);
router.get('/me', getCurrentUser);

module.exports = router;
