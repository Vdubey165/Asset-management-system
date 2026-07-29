const authService = require('../services/authService');

/**
 * POST /api/auth/login
 * Body: { identifier, password }   -- identifier = username OR email
 */
async function login(req, res, next) {
  try {
    const { identifier, password } = req.body;
    const ip = req.ip || req.connection.remoteAddress;
    const browser = req.headers['user-agent'] || 'Unknown';

    const user = await authService.authenticate({ identifier, password, ip, browser });

    // Session creation stays in the controller (HTTP concern), not the service.
    req.session.user = { ...user, loginTime: new Date().toISOString() };

    return res.status(200).json({ success: true, message: 'Login successful.', user: req.session.user });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err.message);
      return res.status(500).json({ success: false, message: 'Could not log out, please try again.' });
    }
    res.clearCookie('connect.sid');
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  });
}

/**
 * GET /api/auth/me
 */
function getCurrentUser(req, res) {
  if (req.session?.user) {
    return res.status(200).json({ success: true, user: req.session.user });
  }
  return res.status(401).json({ success: false, message: 'No active session.' });
}

/**
 * PUT /api/auth/change-password (logged in)
 * Body: { currentPassword, newPassword }
 */
async function changePassword(req, res, next) {
  try {
    await authService.changePassword(req.session.user.id, req.body.currentPassword, req.body.newPassword);
    return res.status(200).json({ success: true, message: 'Password updated.' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/forgot-password (public)
 * Body: { email }
 * Always returns the same success message, whether or not that email
 * belongs to an account - see authService.requestPasswordReset.
 */
async function forgotPassword(req, res, next) {
  try {
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0].trim();
    await authService.requestPasswordReset(req.body.email, clientUrl);
    return res.status(200).json({
      success: true,
      message: 'If an account exists for that email, a reset link has been sent.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/reset-password (public)
 * Body: { token, newPassword }
 */
async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body.token, req.body.newPassword);
    return res.status(200).json({ success: true, message: 'Password reset. You can now log in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, logout, getCurrentUser, changePassword, forgotPassword, resetPassword };
