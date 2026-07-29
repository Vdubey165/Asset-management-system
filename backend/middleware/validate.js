const { validationResult } = require('express-validator');

/**
 * Shared by every route that attaches express-validator rules.
 * Put this after the rule array and before the controller function:
 *   router.post('/', someValidationRules, validate, controllerFn);
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
}

module.exports = validate;
