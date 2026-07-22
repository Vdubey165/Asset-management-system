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

module.exports = { login, logout, getCurrentUser };
