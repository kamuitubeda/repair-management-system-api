const AppError = require('../utils/AppError');
const env = require('../config/env');

function notFound(req, _res, next) {
  next(AppError.notFound(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, message: err.message, ...err.extra });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Body request bukan JSON yang valid.' });
  }
  console.error(err);
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan pada server.',
    ...(env.nodeEnv !== 'production' ? { detail: err.message } : {}),
  });
}

module.exports = { notFound, errorHandler };
