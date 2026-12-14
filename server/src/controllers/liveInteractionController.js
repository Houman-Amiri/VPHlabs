const liveInteractionRepository = require('../repositories/liveInteractionRepository');
const { AppError, asyncHandler } = require('../middlewares/errorHandler');

const liveInteractionController = {
  getCurrent: asyncHandler(async (_req, res) => {
    res.status(200).json({
      success: true,
      data: liveInteractionRepository.findCurrent(),
    });
  }),

  getCurrentMetadata: asyncHandler(async (_req, res) => {
    res.status(200).json({
      success: true,
      data: liveInteractionRepository.findCurrentMetadata(),
    });
  }),

  save: asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('فایل نمونه HTML انتخاب نشده است.', 400, 'NO_HTML_FILE');
    }

    const html = req.file.buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
    if (!html) {
      throw new AppError('فایل HTML خالی است.', 400, 'EMPTY_HTML_FILE');
    }

    const saved = liveInteractionRepository.save({
      file_name: req.file.originalname,
      html_content: html,
      size_bytes: req.file.size,
    });

    res.status(201).json({
      success: true,
      data: saved,
    });
  }),

  remove: asyncHandler(async (_req, res) => {
    liveInteractionRepository.remove();
    res.status(200).json({
      success: true,
      data: null,
      message: 'نمونه HTML حذف شد و نمایش پیش‌فرض فعال شد.',
    });
  }),
};

module.exports = liveInteractionController;
