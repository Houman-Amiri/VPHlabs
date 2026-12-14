const express = require('express');
const contentController = require('../controllers/contentController');
const liveInteractionController = require('../controllers/liveInteractionController');
const liveInteractionSectorController = require('../controllers/liveInteractionSectorController');
const { liveInteractionUpload } = require('../middlewares/liveInteractionUpload');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { validateBody, validateParams } = require('../middlewares/validate');
const {
  createLiveInteractionSectorSchema,
  updateLiveInteractionSectorSchema,
  liveInteractionSectorIdSchema,
} = require('../validators/liveInteractionSectorSchemas');
const {
  contentItemSchema,
  bulkContentSchema,
} = require('../validators/contentSchemas');

const router = express.Router();

router.get('/bootstrap', contentController.getPublicSiteData);
router.get('/live-interaction/sectors', liveInteractionSectorController.listPublic);
router.get(
  '/live-interaction/sectors/admin',
  requireAuth,
  requireRole('admin'),
  liveInteractionSectorController.listAdmin
);
router.get(
  '/live-interaction/sectors/admin/:id/html',
  requireAuth,
  requireRole('admin'),
  validateParams(liveInteractionSectorIdSchema),
  liveInteractionSectorController.getAdminHtml
);
router.get(
  '/live-interaction/sectors/:id/html',
  validateParams(liveInteractionSectorIdSchema),
  liveInteractionSectorController.getPublicHtml
);
router.post(
  '/live-interaction/sectors',
  requireAuth,
  requireRole('admin'),
  validateBody(createLiveInteractionSectorSchema),
  liveInteractionSectorController.create
);
router.put(
  '/live-interaction/sectors/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(liveInteractionSectorIdSchema),
  validateBody(updateLiveInteractionSectorSchema),
  liveInteractionSectorController.update
);
router.delete(
  '/live-interaction/sectors/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(liveInteractionSectorIdSchema),
  liveInteractionSectorController.remove
);
router.post(
  '/live-interaction/sectors/:id/html',
  requireAuth,
  requireRole('admin'),
  validateParams(liveInteractionSectorIdSchema),
  liveInteractionUpload.single('html'),
  liveInteractionSectorController.uploadHtml
);
router.delete(
  '/live-interaction/sectors/:id/html',
  requireAuth,
  requireRole('admin'),
  validateParams(liveInteractionSectorIdSchema),
  liveInteractionSectorController.removeHtml
);
router.get(
  '/live-interaction/metadata',
  requireAuth,
  requireRole('admin'),
  liveInteractionController.getCurrentMetadata
);
router.get('/live-interaction', liveInteractionController.getCurrent);
router.post(
  '/live-interaction',
  requireAuth,
  requireRole('admin'),
  liveInteractionUpload.single('html'),
  liveInteractionController.save
);
router.delete(
  '/live-interaction',
  requireAuth,
  requireRole('admin'),
  liveInteractionController.remove
);
router.get('/', requireAuth, requireRole('admin'), contentController.listAll);
router.put(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(contentItemSchema),
  contentController.upsertOne
);
router.put(
  '/bulk',
  requireAuth,
  requireRole('admin'),
  validateBody(bulkContentSchema),
  contentController.bulkUpsert
);

router.routeMeta = [
  {
    method: 'GET',
    path: '/api/content/bootstrap',
    auth: 'Public',
    summary:
      'Returns dynamic CMS texts, active content, and independent live-interaction sectors. Legacy global HTML is excluded.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction/sectors',
    auth: 'Public',
    summary: 'Returns active editable live-interaction sector metadata; HTML previews load separately on demand.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction/sectors/admin',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary: 'Lists sector metadata, including inactive sectors; HTML is fetched by selected sector.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction/sectors/:id/html',
    auth: 'Public (active sectors only)',
    summary: 'Streams only the selected active sector HTML so large previews are fetched on demand.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction/sectors/admin/:id/html',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary: 'Returns HTML for one sector, including inactive sectors, for the admin preview frame.',
  },
  {
    method: 'POST',
    path: '/api/content/live-interaction/sectors',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: 'JSON live-interaction sector content in Persian and English',
    summary: 'Creates a live-interaction sector with its own text, product links, CTA links and preview frame.',
  },
  {
    method: 'PUT',
    path: '/api/content/live-interaction/sectors/:id',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: 'Partial JSON live-interaction sector content',
    summary: 'Updates only the selected live-interaction sector.',
  },
  {
    method: 'DELETE',
    path: '/api/content/live-interaction/sectors/:id',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary: 'Deletes the selected live-interaction sector and its private HTML preview.',
  },
  {
    method: 'POST',
    path: '/api/content/live-interaction/sectors/:id/html',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: 'multipart/form-data field html (.html/.htm; no application-level size cap)',
    summary: 'Uploads or replaces HTML for exactly one selected live-interaction sector.',
  },
  {
    method: 'DELETE',
    path: '/api/content/live-interaction/sectors/:id/html',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary: 'Removes HTML preview from the selected sector without affecting any other sector.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction/metadata',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary: 'Returns metadata for the deprecated global HTML record without loading its HTML bytes.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction',
    auth: 'Public',
    summary:
      'Returns the retained legacy global HTML record. The public site intentionally does not render it; use per-sector previews instead.',
  },
  {
    method: 'POST',
    path: '/api/content/live-interaction',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: 'multipart/form-data field html (.html/.htm file; no application-level size cap)',
    summary:
      'Retains/replaces a deprecated global HTML record for administrative cleanup only; it cannot replace the public multi-sector matcher.',
  },
  {
    method: 'DELETE',
    path: '/api/content/live-interaction',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary:
      'Removes the deprecated global HTML record without changing any sector content or preview.',
  },
  {
    method: 'GET',
    path: '/api/content',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    query: '?section=home|about|contact|company',
    summary: 'List all editable dynamic site text keys for the Admin CMS.',
  },
  {
    method: 'PUT',
    path: '/api/content',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: '{ content_key, section, label_fa, value_fa, value_en }',
    summary: 'Upsert a single dynamic site text block.',
  },
  {
    method: 'PUT',
    path: '/api/content/bulk',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: '{ items: ContentItem[] }',
    summary: 'Atomically update multiple dynamic page texts across the website.',
  },
];

module.exports = router;
