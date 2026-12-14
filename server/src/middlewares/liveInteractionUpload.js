const path = require('path');
const multer = require('multer');
const { AppError } = require('./errorHandler');

const MAX_LIVE_INTERACTION_HTML_BYTES = 128 * 1024;
const ALLOWED_HTML_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
  'text/plain',
  'application/octet-stream',
]);

const liveInteractionUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_LIVE_INTERACTION_HTML_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (
      !['.html', '.htm'].includes(extension) ||
      !ALLOWED_HTML_TYPES.has(file.mimetype.toLowerCase())
    ) {
      return cb(
        new AppError(
          'فقط فایل HTML با پسوند .html یا .htm قابل بارگذاری است.',
          400,
          'INVALID_HTML_FILE'
        )
      );
    }
    return cb(null, true);
  },
});

module.exports = {
  liveInteractionUpload,
  MAX_LIVE_INTERACTION_HTML_BYTES,
};
