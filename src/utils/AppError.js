/** Error yang aman ditampilkan ke klien, lengkap dengan HTTP status code. */
class AppError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra; // mis. { errors: { field: 'pesan' } }
  }

  static badRequest(msg, extra) { return new AppError(400, msg, extra); }
  static unauthorized(msg = 'Sesi tidak valid, silakan login kembali.') { return new AppError(401, msg); }
  static forbidden(msg = 'Akses ditolak. Anda tidak memiliki hak akses.') { return new AppError(403, msg); }
  static notFound(msg = 'Data tidak ditemukan.') { return new AppError(404, msg); }
  static conflict(msg, extra) { return new AppError(409, msg, extra); }
  static unprocessable(msg, errors) { return new AppError(422, msg, { errors }); }
}

module.exports = AppError;
