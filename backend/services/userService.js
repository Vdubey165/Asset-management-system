const bcrypt = require('bcrypt');
const crypto = require('crypto');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;
const VALID_ROLES = ['Admin', 'Asset Manager', 'Employee'];

async function listUsers() {
  return userRepository.findAll();
}

async function createUser({ fullName, username, email, password, role }) {
  if (!fullName || !fullName.trim()) throw new AppError('Full name is required.', 400);
  if (!username || !username.trim()) throw new AppError('Username is required.', 400);
  if (!email || !email.trim()) throw new AppError('Email is required.', 400);
  if (!password || password.length < 8) throw new AppError('Password must be at least 8 characters.', 400);
  if (!VALID_ROLES.includes(role)) throw new AppError(`Role must be one of: ${VALID_ROLES.join(', ')}`, 400);

  const alreadyExists = await userRepository.existsByUsernameOrEmail(username.trim(), email.trim());
  if (alreadyExists) throw new AppError('That username or email is already in use.', 409);

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const userId = await userRepository.create({
    fullName: fullName.trim(),
    username: username.trim(),
    email: email.trim(),
    hashedPassword,
    role
  });
  return userRepository.findById(userId);
}

async function setUserStatus(userId, status, actingUserId) {
  if (!['Active', 'Inactive'].includes(status)) {
    throw new AppError('Status must be "Active" or "Inactive".', 400);
  }
  if (String(userId) === String(actingUserId) && status === 'Inactive') {
    throw new AppError("You can't deactivate your own account.", 400);
  }
  const target = await userRepository.findById(userId);
  if (!target) throw new AppError('User not found.', 404);

  await userRepository.setStatus(userId, status);
  return userRepository.findById(userId);
}

/**
 * Admin resets someone's password directly (no email flow) and gets the
 * new temporary password back in the response, to hand to that person -
 * same pattern already used at account creation. Simpler than the email
 * flow for an internal tool where the Admin already manages accounts.
 */
async function adminResetPassword(userId) {
  const target = await userRepository.findById(userId);
  if (!target) throw new AppError('User not found.', 404);

  const tempPassword = crypto.randomBytes(6).toString('base64url'); // ~8 readable chars
  const hashedPassword = await bcrypt.hash(tempPassword, SALT_ROUNDS);
  await userRepository.updatePassword(userId, hashedPassword);
  return { user: target, tempPassword };
}

module.exports = { listUsers, createUser, setUserStatus, adminResetPassword };
