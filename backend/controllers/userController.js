const userService = require('../services/userService');

/**
 * GET /api/users
 * Lightweight user directory - needed by the frontend so an Asset
 * Manager can pick who to assign an asset to during checkout, without
 * needing full Admin access to /dashboard/admin.
 */
async function getUsers(req, res, next) {
  try {
    const users = await userService.listUsers();
    return res.status(200).json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/users (Admin only)
 * Creates a new Admin / Asset Manager / Employee account. This is the
 * only supported way to add users beyond the 3 seeded at setup - the
 * seed script is a one-time bootstrap, not an ongoing user-management tool.
 */
async function createUser(req, res, next) {
  try {
    const user = await userService.createUser(req.body);
    return res.status(201).json({ success: true, message: 'User created.', data: user });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/:id/status (Admin only)
 * Deactivates/reactivates an account rather than deleting it, so their
 * history (assignments, requests, audit trail) stays intact.
 */
async function updateUserStatus(req, res, next) {
  try {
    const user = await userService.setUserStatus(req.params.id, req.body.status, req.session.user.id);
    return res.status(200).json({ success: true, message: `User marked ${user.Status}.`, data: user });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/:id/reset-password (Admin only)
 * Generates a new temporary password and returns it in the response -
 * Admin shares it with that person directly, same as account creation.
 */
async function resetPassword(req, res, next) {
  try {
    const { tempPassword } = await userService.adminResetPassword(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Password reset. Share this temporary password with the user directly.',
      tempPassword
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getUsers, createUser, updateUserStatus, resetPassword };
