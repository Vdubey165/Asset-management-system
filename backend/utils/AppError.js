/**
 * Custom error carrying an HTTP status code, so services can throw
 * business-logic errors and the central error handler knows what
 * status to respond with, instead of every controller guessing.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

module.exports = AppError;
