const express = require('express');
const contentController = require('../controllers/contentController');
const liveInteractionController = require('../controllers/liveInteractionController');
const { liveInteractionUpload } = require('../middlewares/liveInteractionUpload');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { validateBody } = require('../middlewares/validate');
const {
  contentItemSchema,
  bulkContentSchema,
} = require('../validators/contentSchemas');

const router = express.Router();

router.get('/bootstrap', contentController.getPublicSiteData);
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
      'Returns dynamic CMS key-value page texts, active banners, charter services, and the optional custom homepage live-interaction demo.',
  },
  {
    method: 'GET',
    path: '/api/content/live-interaction',
    auth: 'Public',
    summary:
      'Returns the optional custom HTML live-interaction demo, or null when the default matcher is active.',
  },
  {
    method: 'POST',
    path: '/api/content/live-interaction',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    body: 'multipart/form-data field html (.html/.htm file; no application-level size cap)',
    summary:
      'Uploads or replaces the homepage live-interaction demo HTML. The page renders it only inside a sandboxed iframe.',
  },
  {
    method: 'DELETE',
    path: '/api/content/live-interaction',
    auth: 'Admin (`requireAuth` + `requireRole("admin")`)',
    summary:
      'Removes the uploaded HTML demo and restores the default live solution matcher.',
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
