const bcrypt = require('bcrypt');
const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');
const loginLogRepository = require('../repositories/loginLogRepository');
const { sendPasswordResetEmail } = require('../utils/mailer');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function toSafeUser(user) {
  return {
    id: user.UserID,
    fullName: user.FullName,
    username: user.Username,
    email: user.Email,
    role: user.Role
  };
}

/**
 * Validates credentials and returns a safe user object (no password hash).
 * Every attempt - success or failure - is written to LoginLogs here,
 * so callers never have to remember to log it separately.
 */
async function authenticate({ identifier, password, ip, browser }) {
  if (!identifier || !password) {
    throw new AppError('Username/Email and password are required.', 400);
  }

  const user = await userRepository.findByIdentifier(identifier);

  if (!user) {
    await loginLogRepository.record({ userId: null, username: identifier, ip, browser, status: 'Failure' });
    throw new AppError('Invalid credentials.', 401);
  }

  if (user.Status !== 'Active') {
    await loginLogRepository.record({ userId: user.UserID, username: identifier, ip, browser, status: 'Failure' });
    throw new AppError('This account is inactive. Contact an Admin.', 403);
  }

  const passwordMatches = await bcrypt.compare(password, user.Password);

  if (!passwordMatches) {
    await loginLogRepository.record({ userId: user.UserID, username: identifier, ip, browser, status: 'Failure' });
    throw new AppError('Invalid credentials.', 401);
  }

  await loginLogRepository.record({ userId: user.UserID, username: user.Username, ip, browser, status: 'Success' });

  return toSafeUser(user);
}

/**
 * Self-service: a logged-in user changes their own password, proving
 * they know the current one first.
 */
async function changePassword(userId, currentPassword, newPassword) {
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters.', 400);
  }

  const currentHash = await userRepository.getPasswordHash(userId);
  if (!currentHash) throw new AppError('User not found.', 404);

  const matches = await bcrypt.compare(currentPassword, currentHash);
  if (!matches) throw new AppError('Current password is incorrect.', 401);

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await userRepository.updatePassword(userId, newHash);
}

/**
 * "Forgot password" step 1: generate a one-time token and email a reset
 * link. Always resolves the same way whether or not the email exists -
 * responding differently would let someone probe which emails are
 * registered users.
 */
async function requestPasswordReset(email, clientUrl) {
  if (!email) throw new AppError('Email is required.', 400);

  const user = await userRepository.findByEmail(email.trim());
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await userRepository.setResetToken(user.UserID, token, expiresAt);

    const resetUrl = `${clientUrl}/reset-password?token=${token}`;
    await sendPasswordResetEmail(user.Email, resetUrl);
  }
  // Same response either way - see comment above.
}

/** "Forgot password" step 2: token from the emailed link, plus a new password. */
async function resetPassword(token, newPassword) {
  if (!token) throw new AppError('Reset token is required.', 400);
  if (!newPassword || newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters.', 400);
  }

  const user = await userRepository.findByValidResetToken(token);
  if (!user) throw new AppError('This reset link is invalid or has expired. Request a new one.', 400);

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await userRepository.updatePassword(user.UserID, newHash);
}

module.exports = { authenticate, toSafeUser, changePassword, requestPasswordReset, resetPassword };
