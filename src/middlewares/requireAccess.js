const authorizationService = require('../services/authorizationService');
const AppError = require('../utils/AppError');
const { asyncHandler } = require('../utils/http');

/**
 * Middleware hak akses berbasis modul.
 * action: 'view' | 'create' | 'update' | 'delete'
 */
module.exports = (moduleCode, action = 'view') =>
  asyncHandler(async (req, _res, next) => {
    const access = await authorizationService.verifyAccess(req.user.id, moduleCode);
    if (!access.permissions[action]) throw AppError.forbidden();
    req.access = access;
    next();
  });
