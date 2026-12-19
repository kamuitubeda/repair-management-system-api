const authService = require('../services/authService');
const authorizationService = require('../services/authorizationService');
const AppError = require('../utils/AppError');
const { asyncHandler, ok } = require('../utils/http');

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  ok(res, await authService.login(email, password), 'Login berhasil');
});

exports.me = asyncHandler(async (req, res) => {
  const user = await authService.findUserById(req.user.id);
  if (!user) throw AppError.unauthorized();
  const sla = await authorizationService.verifyAccess(user.id, 'sla');
  ok(res, {
    id: user.id, name: user.name, email: user.email, role: user.role, roleName: user.roleName,
    permissions: { sla: sla.permissions },
  });
});
