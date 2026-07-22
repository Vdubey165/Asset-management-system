const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const loginLogRepository = require('../repositories/loginLogRepository');
const AppError = require('../utils/AppError');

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

module.exports = { authenticate, toSafeUser };
