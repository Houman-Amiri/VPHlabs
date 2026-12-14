const liveInteractionSectorRepository = require('../repositories/liveInteractionSectorRepository');
const { AppError, asyncHandler } = require('../middlewares/errorHandler');

function notFound() {
  return new AppError('بخش سازمانی مورد نظر یافت نشد.', 404, 'LIVE_INTERACTION_SECTOR_NOT_FOUND');
}

const liveInteractionSectorController = {
  listPublic: asyncHandler(async (_req, res) => {
    res.status(200).json({
      success: true,
      data: liveInteractionSectorRepository.findAll({
        activeOnly: true,
        includeHtml: false,
      }),
    });
  }),

  listAdmin: asyncHandler(async (_req, res) => {
    res.status(200).json({
      success: true,
      data: liveInteractionSectorRepository.findAll({
        activeOnly: false,
        includeHtml: false,
      }),
    });
  }),

  getPublicHtml: asyncHandler(async (req, res) => {
    const preview = liveInteractionSectorRepository.findHtml(req.params.id, {
      activeOnly: true,
    });
    if (!preview?.html_content) {
      throw new AppError('نمونه HTML فعال این حوزه یافت نشد.', 404, 'SECTOR_HTML_NOT_FOUND');
    }
    res.status(200).json({ success: true, data: preview });
  }),

  getAdminHtml: asyncHandler(async (req, res) => {
    const preview = liveInteractionSectorRepository.findHtml(req.params.id, {
      activeOnly: false,
    });
    if (!preview?.html_content) {
      throw new AppError('نمونه HTML این حوزه یافت نشد.', 404, 'SECTOR_HTML_NOT_FOUND');
    }
    res.status(200).json({ success: true, data: preview });
  }),

  create: asyncHandler(async (req, res) => {
    const created = liveInteractionSectorRepository.create(req.body);
    res.status(201).json({ success: true, data: created });
  }),

  update: asyncHandler(async (req, res) => {
    const updated = liveInteractionSectorRepository.update(req.params.id, req.body);
    if (!updated) throw notFound();
    res.status(200).json({ success: true, data: updated });
  }),

  remove: asyncHandler(async (req, res) => {
    const removed = liveInteractionSectorRepository.remove(req.params.id);
    if (!removed) throw notFound();
    res.status(200).json({
      success: true,
      data: { message: 'دکمه و پیش‌نمایش سازمانی حذف شد.' },
    });
  }),

  uploadHtml: asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('فایل نمونه HTML انتخاب نشده است.', 400, 'NO_HTML_FILE');
    }

    const html = req.file.buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
    if (!html) {
      throw new AppError('فایل HTML خالی است.', 400, 'EMPTY_HTML_FILE');
    }

    const saved = liveInteractionSectorRepository.saveHtml(req.params.id, {
      html_content: html,
      file_name: req.file.originalname,
      size_bytes: req.file.size,
    });
    if (!saved) throw notFound();
    res.status(201).json({ success: true, data: saved });
  }),

  removeHtml: asyncHandler(async (req, res) => {
    const updated = liveInteractionSectorRepository.removeHtml(req.params.id);
    if (!updated) throw notFound();
    res.status(200).json({ success: true, data: updated });
  }),
};

module.exports = liveInteractionSectorController;
