const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Isolate test database in a temporary file so WAL & all pragmas run faithfully
const tmpDbPath = path.join(
  os.tmpdir(),
  `vphlabs-test-${process.pid}-${Date.now()}.db`
);
process.env.SQLITE_DB_PATH = tmpDbPath;
process.env.NODE_ENV = 'test';

const env = require('../src/config/env');
const {
  cleanEnvCredential,
  buildPasswordCandidates,
} = require('../src/utils/credentialNormalizer');
const { closeDb } = require('../src/connection/db');
const { runMigrations } = require('../src/migrations/runner');
const { seedDatabase } = require('../src/seeds/seed');
const userRepository = require('../src/repositories/userRepository');
const liveInteractionSectorRepository = require('../src/repositories/liveInteractionSectorRepository');
const { createApp } = require('../src/app');

let app;
let adminToken;
let viewerToken;

test.before(() => {
  const mig = runMigrations();
  assert.equal(mig.total, 9);
  seedDatabase();
  app = createApp();

  const adminUser = userRepository.findByEmailWithHash(env.seedAdminEmail);
  adminToken = jwt.sign(
    { sub: adminUser.id, email: adminUser.email, role: adminUser.role },
    env.jwtSecret,
    { expiresIn: '1h' }
  );

  // Create a viewer user to test requireRole('admin') 403 enforcement
  const viewerUser = userRepository.create({
    name: 'کاربر مشاهده‌گر',
    email: 'viewer@vphlabs.com',
    password_hash: bcrypt.hashSync('ViewerPass123!', 10),
    role: 'viewer',
  });
  viewerToken = jwt.sign(
    { sub: viewerUser.id, email: viewerUser.email, role: viewerUser.role },
    env.jwtSecret,
    { expiresIn: '1h' }
  );
});

test.after(() => {
  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(tmpDbPath + suffix)) {
      fs.unlinkSync(tmpDbPath + suffix);
    }
  }
});

test('Architecture Guardrail: Controllers never import db.js or better-sqlite3 directly', () => {
  const controllersDir = path.resolve(__dirname, '../src/controllers');
  const files = fs.readdirSync(controllersDir).filter((f) => f.endsWith('.js'));
  assert.ok(files.length >= 8);

  for (const file of files) {
    const src = fs.readFileSync(path.join(controllersDir, file), 'utf8');
    assert.ok(
      !src.includes('connection/db') && !src.includes('better-sqlite3'),
      `Controller ${file} must use repositories instead of touching db directly`
    );
  }
});

test('Migration Runner: Idempotent re-run applies 0 duplicate migrations', () => {
  const secondRun = runMigrations();
  assert.equal(secondRun.applied.length, 0);
  assert.equal(secondRun.total, 9);
});

test('Migration 009 renames legacy DocMind product and sector names and slugs', () => {
  const db = new Database(':memory:');
  try {
    const migrationsDir = path.resolve(__dirname, '../src/migrations');
    const priorMigrations = fs
      .readdirSync(migrationsDir)
      .filter((file) => /^00[1-8]_.*\.sql$/.test(file))
      .sort();
    for (const file of priorMigrations) {
      db.exec(fs.readFileSync(path.join(migrationsDir, file), 'utf8'));
    }

    db.prepare(`
      INSERT INTO products (
        slug, title_fa, title_en, summary_fa, summary_en,
        description_fa, description_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      'vira-docmind-ai',
      'ویرا داک‌مایند (VIRA DocMind AI)',
      'VIRA DocMind AI — Enterprise RAG',
      'VIRA DocMind AI',
      'VIRA DocMind AI',
      'VIRA DocMind AI',
      'VIRA DocMind AI supports document search.'
    );

    const insertSector = db.prepare(`
      INSERT INTO live_interaction_sectors (
        slug, label_fa, label_en, recommended_slug, recommended_name_fa,
        recommended_name_en, product_url, consultation_url_fa, consultation_url_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertSector.run(
      'docmind-ai',
      'ویرا داک‌مایند (VIRA DocMind AI)',
      'VIRA DocMind AI',
      'vira-docmind-ai',
      'ویرا داک‌مایند (VIRA DocMind AI)',
      'VIRA DocMind AI',
      '/products/vira-docmind-ai',
      '/contact?subject=VIRA%20DocMind%20AI',
      'Consultation: VIRA DocMind AI'
    );
    insertSector.run(
      'government',
      'ادارات، سازمان‌ها و بانک‌ها',
      'Government Offices & Banking',
      'vira-docmind-ai',
      'ویرا داک‌مایند (VIRA DocMind AI)',
      'VIRA DocMind AI',
      '/products/vira-docmind-ai',
      '/contact?subject=VIRA%20DocMind%20AI',
      'Consultation: VIRA DocMind AI'
    );

    db.exec(
      fs.readFileSync(
        path.join(migrationsDir, '009_rename_docmind_brand.sql'),
        'utf8'
      )
    );

    const product = db
      .prepare('SELECT slug, title_fa, title_en, description_en FROM products')
      .get();
    assert.equal(product.slug, 'vira-docmind');
    assert.equal(product.title_fa, 'ویرا داک‌مایند (VIRA DocMind)');
    assert.equal(product.title_en, 'VIRA DocMind — Enterprise RAG');
    assert.ok(!product.description_en.includes('DocMind AI'));

    const docmindSector = db
      .prepare('SELECT * FROM live_interaction_sectors WHERE slug = ?')
      .get('docmind');
    assert.ok(docmindSector);
    assert.equal(docmindSector.recommended_slug, 'vira-docmind');
    assert.equal(docmindSector.product_url, '/products/vira-docmind');
    assert.ok(!docmindSector.label_en.includes('DocMind AI'));
    assert.ok(!docmindSector.consultation_url_fa.includes('DocMind%20AI'));

    const governmentSector = db
      .prepare('SELECT * FROM live_interaction_sectors WHERE slug = ?')
      .get('government');
    assert.equal(governmentSector.recommended_slug, 'vira-docmind');
    assert.equal(governmentSector.product_url, '/products/vira-docmind');
    assert.ok(!governmentSector.recommended_name_en.includes('DocMind AI'));
    assert.ok(!governmentSector.consultation_url_fa.includes('DocMind%20AI'));
  } finally {
    db.close();
  }
});

test('Seed Admin Sync: Re-syncs stale persistent-disk admin username & password on startup', () => {
  const currentAdmin = userRepository.findByEmailWithHash(env.seedAdminEmail);
  assert.ok(currentAdmin);

  // Simulate an older persistent SQLite disk where admin had a stale username & password
  userRepository.updateCredentials(currentAdmin.id, {
    email: 'old-admin@example.com',
    password_hash: bcrypt.hashSync('OldStalePassword!123', 10),
  });
  assert.equal(userRepository.findByEmailWithHash(env.seedAdminEmail), null);

  // Running seedDatabase() on container boot must migrate & sync credentials automatically
  seedDatabase();

  const syncedAdmin = userRepository.findByEmailWithHash(env.seedAdminEmail);
  assert.ok(syncedAdmin);
  assert.equal(syncedAdmin.id, currentAdmin.id);
  assert.equal(syncedAdmin.email, 'VPHAdmin');
  assert.equal(
    bcrypt.compareSync(env.seedAdminPassword, syncedAdmin.password_hash),
    true
  );

  // Verify RTL copy-paste BiDi marks, KEY= prefixes, quotes & Persian digits normalize cleanly
  assert.equal(
    cleanEnvCredential('\u200fSEED_ADMIN_EMAIL="VPHAdmin"\u200e', 'SEED_ADMIN_EMAIL'),
    'VPHAdmin'
  );
  assert.equal(
    cleanEnvCredential('\u200f"ShA۵۴۰۲۱۰.۳۲۱"\u200f', 'SEED_ADMIN_PASSWORD'),
    'ShA540210.321'
  );
  assert.ok(
    userRepository.findByEmailWithHash('\u200fVPHAdmin\u200e') !== null
  );
  assert.ok(
    buildPasswordCandidates('\u200fShA۵۴۰۲۱۰.۳۲۱\u200e').includes('ShA540210.321')
  );
});

test('GET /api/health returns database connection & applied migrations status', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, 'ok');
  assert.equal(res.body.data.database, 'connected');
  assert.equal(res.body.data.migrationsCount, 8);
  assert.equal(res.body.data.adminReady, true);
  assert.equal(res.body.data.build, '2026.10.28-r12');
});

test('GET /api/content/bootstrap returns charter services, charter banners, team members, courses & updated contact info', async () => {
  const res = await request(app).get('/api/content/bootstrap').expect(200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.banners.length, 3);
  assert.ok(res.body.data.banners[0].title_fa.length > 10);
  assert.equal(res.body.data.services.length, 12);
  assert.equal(res.body.data.teamMembers.length, 3);
  assert.ok(res.body.data.courses.length >= 1);
  assert.equal(res.body.data.contents['company.reg_number'].en, '3545');
  assert.equal(res.body.data.contents['company.national_id'], undefined);
  assert.equal(res.body.data.contents['company.mechanized_no'], undefined);
  assert.equal(res.body.data.contents['contact.phone'].fa, '0912 576 2296');
  assert.equal(res.body.data.contents['contact.postal_code'].fa, '6571611860');
  assert.ok(
    res.body.data.contents['contact.address_fa'].fa.includes('خیابان سعدی')
  );
  assert.equal(res.body.data.liveInteraction, null);
  assert.equal(res.body.data.liveInteractionSectors.length, 5);
  assert.equal(
    res.body.data.liveInteractionSectors[0].slug,
    'government'
  );
  const docmind = res.body.data.liveInteractionSectors.find(
    (sector) => sector.slug === 'docmind'
  );
  assert.ok(docmind);
  assert.equal(docmind.label_fa, 'ویرا داک‌مایند');
  assert.equal(docmind.has_html, true);
  assert.equal(docmind.html_content, undefined);
  assert.equal(
    res.body.data.liveInteractionSectors[0].label_fa,
    'ادارات، سازمان‌ها و بانک‌ها'
  );
});

test('Product interactive demos attach to their matching sectors without replacing custom HTML', async () => {
  const endpoint = '/api/content/live-interaction/sectors';
  const demos = [
    {
      sectorSlug: 'industrial',
      productSlug: 'vira-autoguard-industrial',
      fileName: 'vira-autoguard-industrial-interactive-demo.html',
      marker: 'VIRA AutoGuard AI',
    },
    {
      sectorSlug: 'enterprise',
      productSlug: 'vira-corpinsight-bi',
      fileName: 'vira-corpinsight-bi-interactive-demo.html',
      marker: 'VIRA CorpInsight BI',
    },
    {
      sectorSlug: 'infrastructure',
      productSlug: 'vira-coreops-llm-gateway',
      fileName: 'vira-coreops-llm-gateway-interactive-demo.html',
      marker: 'VIRA CoreOps · LLM Gateway',
    },
  ];

  for (const demo of demos) {
    const sector = liveInteractionSectorRepository.findBySlug(demo.sectorSlug);
    assert.ok(sector, `Expected seeded sector ${demo.sectorSlug}`);
    assert.equal(sector.recommended_slug, demo.productSlug);
    assert.equal(sector.has_html, true);

    const response = await request(app)
      .get(`${endpoint}/${sector.id}/html`)
      .expect(200);
    assert.equal(response.body.data.file_name, demo.fileName);
    assert.ok(response.body.data.html_content.includes(demo.marker));
    assert.ok(!response.body.data.html_content.includes('__VPH_FONT_'));
    assert.ok(response.body.data.html_content.includes('base64,'));
    assert.ok(response.body.data.html_content.includes('viewport-fit=cover'));
    assert.ok(response.body.data.html_content.includes('prefers-reduced-motion: reduce'));
  }

  const sector = liveInteractionSectorRepository.findBySlug('industrial');
  const originalHtml = {
    html_content: sector.html_content,
    file_name: sector.file_name,
    size_bytes: sector.size_bytes,
  };
  const adminHtml = '<!doctype html><html><body>admin-edited demo</body></html>';
  try {
    liveInteractionSectorRepository.saveHtml(sector.id, {
      html_content: adminHtml,
      file_name: 'admin-edited.html',
      size_bytes: Buffer.byteLength(adminHtml),
    });
    assert.equal(
      liveInteractionSectorRepository.seedHtmlOnce(
        'industrial',
        {
          html_content: '<!doctype html><html><body>seed overwrite</body></html>',
          file_name: 'replacement.html',
          size_bytes: 55,
        },
        'test-industrial-demo-does-not-overwrite-admin-html'
      ),
      0
    );
    seedDatabase();
    assert.equal(
      liveInteractionSectorRepository.findBySlug('industrial').html_content,
      adminHtml
    );
  } finally {
    liveInteractionSectorRepository.saveHtml(sector.id, originalHtml);
  }
});

test('DocMind seed upgrades the unchanged font template without overwriting admin HTML', () => {
  const sector = liveInteractionSectorRepository.findBySlug('docmind');
  const originalHtml = {
    html_content: sector.html_content,
    file_name: sector.file_name,
    size_bytes: sector.size_bytes,
  };
  const fileName = 'vira-docmind-interactive-demo.html';
  const defaultHtml = fs.readFileSync(
    path.join(__dirname, '../src/seeds/demos', fileName),
    'utf8'
  ).trim();
  const fontComment =
    '  /* Vazirmatn Variable 5.3.1, embedded from @fontsource-variable (OFL-1.1). */\n';
  const fontBlockStart = defaultHtml.indexOf(fontComment);
  let fontCursor = defaultHtml.indexOf('@font-face', fontBlockStart);
  for (let face = 0; face < 3; face += 1) {
    const opening = defaultHtml.indexOf('{', fontCursor);
    let depth = 0;
    for (let index = opening; index < defaultHtml.length; index += 1) {
      if (defaultHtml[index] === '{') depth += 1;
      if (defaultHtml[index] === '}') depth -= 1;
      if (depth === 0) {
        fontCursor = index + 1;
        break;
      }
    }
    if (face < 2) fontCursor = defaultHtml.indexOf('@font-face', fontCursor);
  }
  while (defaultHtml[fontCursor] === '\n') fontCursor += 1;
  const legacyFontBlock = defaultHtml
    .slice(fontBlockStart, fontCursor)
    .replace(
      '/* Vazirmatn Variable 5.3.1, embedded from @fontsource-variable (OFL-1.1). */',
      '/* Self-contained visual refresh: the local variable fonts keep working in the sandboxed preview. */'
    );
  const withoutFontBlock =
    defaultHtml.slice(0, fontBlockStart) + defaultHtml.slice(fontCursor);
  const legacyFontPosition = withoutFontBlock.indexOf(
    '  :root {\n    color-scheme: light;\n    --ink: #18233d;'
  );
  let previousHtml =
    withoutFontBlock.slice(0, legacyFontPosition) +
    legacyFontBlock +
    withoutFontBlock.slice(legacyFontPosition);
  previousHtml = [
    [
      '<title>VIRA DocMind — Interactive concept demo</title>',
      '<title>VIRA DocMind AI — Interactive concept demo</title>',
    ],
    [
      '<strong>VIRA <span style="color:#315ee8">DocMind</span></strong>',
      '<strong>VIRA <span style="color:#315ee8">DocMind</span> AI</strong>',
    ],
    [
      '--shadow: 0 14px 42px rgba(21, 44, 82, .08);\n      font-family: "Vazirmatn Local", sans-serif;',
      '--shadow: 0 14px 42px rgba(21, 44, 82, .08);\n      font-family: "Vazirmatn Local", Tahoma, "Segoe UI", sans-serif;',
    ],
    [
      '--shadow: 0 18px 55px rgba(26, 43, 77, .09);\n    font-family: "Vazirmatn Local", sans-serif;',
      '--shadow: 0 18px 55px rgba(26, 43, 77, .09);\n    font-family: "Vazirmatn Local", Tahoma, sans-serif;',
    ],
    [
      'html[lang="en"] body { font-family: "Vazirmatn Local", sans-serif; }',
      'html[lang="en"] body { font-family: "Vazirmatn Local", Arial, sans-serif; }',
    ],
    [
      'html[lang="fa"] body { font-family: "Vazirmatn Local", sans-serif; }',
      'html[lang="fa"] body { font-family: "Vazirmatn Local", Tahoma, sans-serif; }',
    ],
    [
      'text-align: left; font-family: "Vazirmatn Local", sans-serif; font-size: 10px;',
      'text-align: left; font-family: "Vazirmatn Local", Arial, sans-serif; font-size: 10px;',
    ],
  ].reduce((html, [current, previous]) => html.replace(current, previous), previousHtml);
  assert.equal(
    crypto.createHash('sha256').update(previousHtml, 'utf8').digest('hex'),
    '7c10e8c77648a19ce994b3b6efa266dc1bcdaf6f2c62eebf7b5c7591d3f7a97c'
  );

  try {
    liveInteractionSectorRepository.saveHtml(sector.id, {
      html_content: previousHtml,
      file_name: fileName,
      size_bytes: Buffer.byteLength(previousHtml, 'utf8'),
    });
    seedDatabase();
    assert.equal(
      liveInteractionSectorRepository.findBySlug('docmind').html_content,
      defaultHtml
    );

    const adminHtml = '<!doctype html><html><body>admin-owned DocMind</body></html>';
    liveInteractionSectorRepository.saveHtml(sector.id, {
      html_content: adminHtml,
      file_name: fileName,
      size_bytes: Buffer.byteLength(adminHtml, 'utf8'),
    });
    seedDatabase();
    assert.equal(
      liveInteractionSectorRepository.findBySlug('docmind').html_content,
      adminHtml
    );
  } finally {
    liveInteractionSectorRepository.saveHtml(sector.id, originalHtml);
  }
});

test('Live Interaction HTML: admin upload accepts files larger than the former cap and can restore the default matcher', async () => {
  const endpoint = '/api/content/live-interaction';
  const demoHtml = '<!doctype html><html><body><button>شروع تعامل</button><script>document.querySelector("button").textContent = "آماده";</script></body></html>';

  await request(app).get(endpoint).expect(200).then((res) => {
    assert.equal(res.body.data, null);
  });

  await request(app)
    .post(endpoint)
    .attach('html', Buffer.from(demoHtml), {
      filename: 'live-demo.html',
      contentType: 'text/html',
    })
    .expect(401);

  await request(app)
    .post(endpoint)
    .set('Authorization', `Bearer ${viewerToken}`)
    .attach('html', Buffer.from(demoHtml), {
      filename: 'live-demo.html',
      contentType: 'text/html',
    })
    .expect(403);

  const uploaded = await request(app)
    .post(endpoint)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from(demoHtml), {
      filename: 'live-demo.html',
      contentType: 'text/html',
    })
    .expect(201);

  assert.equal(uploaded.body.data.file_name, 'live-demo.html');
  assert.equal(uploaded.body.data.html_content, demoHtml);
  assert.equal(uploaded.body.data.size_bytes, Buffer.byteLength(demoHtml));

  const bootstrap = await request(app).get('/api/content/bootstrap').expect(200);
  assert.equal(bootstrap.body.data.liveInteraction, null);
  assert.equal(bootstrap.body.data.liveInteractionSectors.length, 5);

  await request(app)
    .post(endpoint)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from('<p>not an html filename</p>'), {
      filename: 'demo.txt',
      contentType: 'text/plain',
    })
    .expect(400);

  const largerHtml = `<!doctype html><html><body>${'x'.repeat(256 * 1024)}</body></html>`;
  const largerUpload = await request(app)
    .post(endpoint)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from(largerHtml), {
      filename: 'larger-demo.html',
      contentType: 'text/html',
    })
    .expect(201);
  assert.equal(largerUpload.body.data.file_name, 'larger-demo.html');
  assert.equal(largerUpload.body.data.size_bytes, Buffer.byteLength(largerHtml));
  assert.ok(largerUpload.body.data.size_bytes > 128 * 1024);

  await request(app)
    .delete(endpoint)
    .set('Authorization', `Bearer ${viewerToken}`)
    .expect(403);

  await request(app)
    .delete(endpoint)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);

  const restored = await request(app).get(endpoint).expect(200);
  assert.equal(restored.body.data, null);
});

test('Live Interaction Sectors: bilingual sector CRUD, safe links, and HTML previews stay independent', async () => {
  const endpoint = '/api/content/live-interaction/sectors';
  const publicList = await request(app).get(endpoint).expect(200);
  assert.equal(publicList.body.data.length, 5);
  assert.equal(publicList.body.data[0].slug, 'government');
  assert.equal(publicList.body.data[0].has_html, false);
  assert.equal(publicList.body.data[0].html_content, undefined);

  await request(app).get(`${endpoint}/admin`).expect(401);
  await request(app)
    .get(`${endpoint}/admin`)
    .set('Authorization', `Bearer ${viewerToken}`)
    .expect(403);

  const adminList = await request(app)
    .get(`${endpoint}/admin`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  const government = adminList.body.data.find((sector) => sector.slug === 'government');
  assert.ok(government);
  assert.equal(government.label_fa, 'ادارات، سازمان‌ها و بانک‌ها');
  assert.equal(government.label_en, 'Government Offices & Banking');

  const docmind = adminList.body.data.find((sector) => sector.slug === 'docmind');
  assert.ok(docmind);
  assert.equal(docmind.label_fa, 'ویرا داک‌مایند');
  assert.equal(docmind.has_html, true);
  assert.equal(docmind.html_content, undefined);
  const seededDocmindPreview = await request(app)
    .get(`${endpoint}/${docmind.id}/html`)
    .expect(200);
  assert.equal(seededDocmindPreview.body.data.file_name, 'vira-docmind-interactive-demo.html');
  assert.ok(seededDocmindPreview.body.data.html_content.includes('VIRA DocMind'));
  assert.ok(!seededDocmindPreview.body.data.html_content.includes('VIRA DocMind AI'));
  assert.ok(seededDocmindPreview.body.data.html_content.includes('دموی مفهومی'));
  assert.ok(seededDocmindPreview.body.data.html_content.includes('RAG'));
  assert.ok(
    seededDocmindPreview.body.data.html_content.includes('در این سند ساختگی')
  );

  const updated = await request(app)
    .put(`${endpoint}/${government.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      impact_en: 'Faster, audited government document workflows',
      product_url: '/products/vira-docmind?source=matcher',
      consultation_cta_fa: 'گفت‌وگو با کارشناس',
    })
    .expect(200);
  assert.equal(updated.body.data.impact_en, 'Faster, audited government document workflows');
  assert.equal(updated.body.data.product_url, '/products/vira-docmind?source=matcher');
  assert.equal(updated.body.data.consultation_cta_fa, 'گفت‌وگو با کارشناس');

  await request(app)
    .put(`${endpoint}/${government.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ product_url: 'javascript:alert(1)' })
    .expect(400);

  const created = await request(app)
    .post(endpoint)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      slug: 'test-sector',
      label_fa: 'حوزه آزمایشی',
      label_en: 'Test sector',
      architecture_fa: 'معماری آزمایشی مستقل',
      product_url: '/products',
      sort_order: 20,
    })
    .expect(201);
  const testSectorId = created.body.data.id;

  const html = '<!doctype html><html><body><button>پیش‌نمایش دولتی</button></body></html>';
  const uploadedGovernment = await request(app)
    .post(`${endpoint}/${government.id}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from(html), {
      filename: 'government-preview.html',
      contentType: 'text/html',
    })
    .expect(201);
  assert.equal(uploadedGovernment.body.data.html_content, html);

  const testHtml = '<!doctype html><p>پیش‌نمایش آزمایشی مستقل</p>';
  await request(app)
    .post(`${endpoint}/${testSectorId}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from(testHtml), {
      filename: 'test-preview.html',
      contentType: 'text/html',
    })
    .expect(201);

  const withPreviews = await request(app).get(endpoint).expect(200);
  const publicGovernment = withPreviews.body.data.find((sector) => sector.id === government.id);
  const publicTestSector = withPreviews.body.data.find((sector) => sector.id === testSectorId);
  assert.equal(publicGovernment.has_html, true);
  assert.equal(publicTestSector.has_html, true);
  assert.equal(publicGovernment.html_content, undefined);
  assert.equal(publicTestSector.html_content, undefined);

  await request(app)
    .get(`${endpoint}/${government.id}/html`)
    .expect(200)
    .then((res) => {
      assert.equal(res.body.data.html_content, html);
      assert.equal(res.body.data.file_name, 'government-preview.html');
    });
  await request(app)
    .get(`${endpoint}/admin/${government.id}/html`)
    .set('Authorization', `Bearer ${viewerToken}`)
    .expect(403);
  await request(app)
    .get(`${endpoint}/admin/${government.id}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200)
    .then((res) => assert.equal(res.body.data.html_content, html));

  await request(app)
    .delete(`${endpoint}/${government.id}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  const afterOneRemoval = await request(app).get(endpoint).expect(200);
  assert.equal(
    afterOneRemoval.body.data.find((sector) => sector.id === government.id).has_html,
    false
  );
  assert.equal(
    afterOneRemoval.body.data.find((sector) => sector.id === testSectorId).has_html,
    true
  );
  await request(app).get(`${endpoint}/${government.id}/html`).expect(404);
  await request(app)
    .get(`${endpoint}/${testSectorId}/html`)
    .expect(200)
    .then((res) => assert.equal(res.body.data.html_content, testHtml));

  await request(app)
    .delete(`${endpoint}/${testSectorId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  const afterDelete = await request(app).get(endpoint).expect(200);
  assert.equal(afterDelete.body.data.some((sector) => sector.id === testSectorId), false);

  const adminEditedDocmindHtml = '<!doctype html><p>نسخه ویرایش‌شده توسط ادمین</p>';
  await request(app)
    .post(`${endpoint}/${docmind.id}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('html', Buffer.from(adminEditedDocmindHtml), {
      filename: 'admin-docmind-preview.html',
      contentType: 'text/html',
    })
    .expect(201);

  // Startup seeding must not overwrite admin-authored data or recreate deleted rows.
  seedDatabase();
  const afterReseed = await request(app)
    .get(`${endpoint}/admin`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(afterReseed.body.data.length, 5);
  assert.equal(
    afterReseed.body.data.find((sector) => sector.id === government.id).impact_en,
    'Faster, audited government document workflows'
  );
  assert.equal(
    afterReseed.body.data.find((sector) => sector.id === docmind.id).has_html,
    true
  );
  const preservedDocmindHtml = await request(app)
    .get(`${endpoint}/admin/${docmind.id}/html`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(preservedDocmindHtml.body.data.html_content, adminEditedDocmindHtml);

  for (const sector of afterReseed.body.data) {
    await request(app)
      .delete(`${endpoint}/${sector.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  }
  seedDatabase();
  const afterDeletingAll = await request(app)
    .get(`${endpoint}/admin`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(afterDeletingAll.body.data.length, 0);
});

test('Team CRUD & Bearer-first Auth: Admin can manage colleagues with LinkedIn & Instagram even if stale cookie exists', async () => {
  const created = await request(app)
    .post('/api/team')
    .set('Cookie', 'vph_token=stale-invalid-cookie-value')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      full_name_fa: 'مهندس مریم کاظمی',
      role_fa: 'متخصص پردازش زبان طبیعی فارسی',
      bio_fa: 'پژوهشگر مدل‌های زبانی بزرگ و سیستم‌های بازیابی دانش سازمانی.',
      linkedin_url: 'https://www.linkedin.com/in/maryam-kazemi',
      instagram_url: 'https://www.instagram.com/maryam.kazemi.ai',
      sort_order: 5,
      is_active: true,
    })
    .expect(201);

  assert.equal(created.body.data.full_name_fa, 'مهندس مریم کاظمی');
  assert.equal(
    created.body.data.linkedin_url,
    'https://www.linkedin.com/in/maryam-kazemi'
  );

  const updated = await request(app)
    .put(`/api/team/${created.body.data.id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ role_fa: 'سرپرست آزمایشگاه NLP' })
    .expect(200);
  assert.equal(updated.body.data.role_fa, 'سرپرست آزمایشگاه NLP');

  await request(app)
    .delete(`/api/team/${created.body.data.id}`)
    .set('X-VPH-Auth', adminToken)
    .expect(200);

  // Verify fallback when intermediate proxy strips Authorization & X-VPH-Auth and blocks cookies
  await request(app)
    .get(`/api/admin/stats?_vph_auth=${encodeURIComponent(adminToken)}`)
    .expect(200);
});

test('GET /api/products supports pagination, sorting, and SQL LIKE search', async () => {
  const pageRes = await request(app)
    .get('/api/products?page=1&limit=2&sortBy=sort_order&order=asc')
    .expect(200);

  assert.equal(pageRes.body.data.length, 2);
  assert.equal(pageRes.body.pagination.total, 6);
  assert.equal(pageRes.body.pagination.totalPages, 3);
  assert.equal(pageRes.body.data[0].slug, 'vira-docmind');

  const searchRes = await request(app)
    .get(`/api/products?q=${encodeURIComponent('اتوگارد')}`)
    .expect(200);
  assert.equal(searchRes.body.data.length, 1);
  assert.equal(searchRes.body.data[0].slug, 'vira-autoguard-industrial');

  await request(app).get('/api/products/non-existent-slug').expect(404);
});

test('GET /api/articles, view counter, like button & SEO sitemap/robots work', async () => {
  const listRes = await request(app).get('/api/articles?page=1&limit=3').expect(200);
  assert.equal(listRes.body.data.length, 3);
  assert.ok(Array.isArray(listRes.body.categories));

  const detailRes = await request(app)
    .get('/api/articles/enterprise-rag-architecture-iran')
    .expect(200);
  const initialLikes = detailRes.body.data.likes_count;

  const likeRes = await request(app)
    .post('/api/articles/enterprise-rag-architecture-iran/like')
    .expect(200);
  assert.equal(likeRes.body.data.likes_count, initialLikes + 1);

  const sitemapRes = await request(app).get('/sitemap.xml').expect(200);
  assert.match(sitemapRes.headers['content-type'], /xml/);
  assert.ok(sitemapRes.text.includes('enterprise-rag-architecture-iran'));

  const robotsRes = await request(app).get('/robots.txt').expect(200);
  assert.ok(robotsRes.text.includes('Disallow: /admin'));
});

test('GET /api/search runs unified SQL LIKE search across products and articles', async () => {
  const res = await request(app)
    .get(`/api/search?q=${encodeURIComponent('اتوماسیون')}`)
    .expect(200);
  assert.ok(res.body.data.products.length >= 1);
  assert.ok(res.body.data.articles.length >= 1);
});

test('POST /api/contacts validates with Zod, normalizes Persian phone digits & sanitizes XSS', async () => {
  await request(app)
    .post('/api/contacts')
    .send({ full_name: 'الف', email: 'bad-email', phone: '123', subject: 'x', message: 'short' })
    .expect(400);

  const validRes = await request(app)
    .post('/api/contacts')
    .send({
      full_name: 'مهندس علی رضایی',
      organization: 'سازمان فناوری اطلاعات استان همدان',
      email: 'rezaei@example.ir',
      phone: '۰۹۱۲۳۴۵۶۷۸۹',
      subject: 'درخواست پایلوت ویرا داک‌مایند',
      department: 'ai-consulting',
      message: 'سلام، لطفاً شرایط استقرار بومی سامانه را ارسال فرمایید. <script>alert(1)</script>',
    })
    .expect(201);

  assert.equal(validRes.body.success, true);

  // Verify stored message stripped <script> tag
  const adminList = await request(app)
    .get('/api/contacts')
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
  const saved = adminList.body.data.find((m) => m.email === 'rezaei@example.ir');
  assert.ok(saved);
  assert.ok(!saved.message.includes('<script>'));
  assert.equal(saved.phone, '09123456789');
});

test('RBAC: requireAuth (401) and requireRole("admin") (403) protect CMS mutations', async () => {
  await request(app)
    .post('/api/products')
    .send({ title_fa: 'تست' })
    .expect(401);

  await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${viewerToken}`)
    .send({
      slug: 'unauthorized-prod',
      title_fa: 'محصول غیرمجاز',
      summary_fa: 'خلاصه تستی برای بررسی عدم دسترسی نقش مشاهده‌گر',
      description_fa: 'توضیحات کامل تستی برای بررسی عدم دسترسی نقش مشاهده‌گر در سیستم.',
    })
    .expect(403);

  const createdRes = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      slug: 'vira-speech-analytics',
      title_fa: 'ویرا آوا (تحلیل هوشمند گفتار فارسی)',
      title_en: 'VIRA Ava Speech Analytics',
      summary_fa: 'تبدیل گفتار به متن جلسات رسمی و مراکز تماس سازمانی با دقت بالا.',
      description_fa: 'سامانه بومی تبدیل گفتار به متن فارسی ویژه صورت‌جلسات هیئت‌مدیره و مراکز تماس.',
      category: 'enterprise-ai',
      features: ['تشخیص گوینده', 'استقرار آفلاین'],
      target_sector: 'enterprise',
    })
    .expect(201);

  const createdId = createdRes.body.data.id;

  const updatedRes = await request(app)
    .put(`/api/products/${createdId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      badge: 'جدید',
      badge_en: 'New Release',
      features_en: ['Speaker Diarization', 'Air-Gapped Deployment'],
    })
    .expect(200);
  assert.equal(updatedRes.body.data.badge, 'جدید');
  assert.equal(updatedRes.body.data.badge_en, 'New Release');
  assert.deepEqual(updatedRes.body.data.features_en, [
    'Speaker Diarization',
    'Air-Gapped Deployment',
  ]);

  await request(app)
    .delete(`/api/products/${createdId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
});

test('Training Courses CRUD + Modality Tags + Training Contact Inquiry', async () => {
  // 1. Seeded sample course exists in public list & bootstrap
  const listRes = await request(app).get('/api/courses').expect(200);
  assert.ok(listRes.body.data.length >= 1);
  assert.equal(listRes.body.data[0].is_in_person, true);
  assert.equal(listRes.body.data[0].is_online, true);
  assert.ok(Array.isArray(listRes.body.data[0].syllabus_fa));
  assert.ok(listRes.body.data[0].syllabus_fa.length >= 1);

  // 2. Admin creates a course with Online-only checkbox
  const createdCourse = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title_fa: 'کارگاه امنیت هوش مصنوعی و حاکمیت داده',
      title_en: 'AI Security & Data Governance Workshop',
      syllabus_fa: ['فصل اول: تهدیدات پرامپت اینجکشن', 'فصل دوم: ممیزی مدل‌های زبانی'],
      is_in_person: false,
      is_online: true,
    })
    .expect(201);

  const courseId = createdCourse.body.data.id;
  assert.equal(createdCourse.body.data.is_in_person, false);
  assert.equal(createdCourse.body.data.is_online, true);

  // 3. Rejects creating a course when NEITHER حضوری nor آنلاین is checked
  await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title_fa: 'دوره بدون تگ برگزاری',
      syllabus_fa: ['سرفصل آزمایشی'],
      is_in_person: false,
      is_online: false,
    })
    .expect(400);

  // 4. Contact inquiry supports department='training'
  await request(app)
    .post('/api/contacts')
    .send({
      full_name: 'مهندس سارا رضایی',
      email: 'sara@company.ir',
      phone: '۰۹۱۲۵۷۶۲۲۹۶',
      department: 'training',
      subject: 'درخواست ثبت‌نام دوره آموزشی (آنلاین)',
      message: 'با سلام، متقاضی ثبت‌نام در دوره امنیت هوش مصنوعی به صورت آنلاین هستم.',
    })
    .expect(201);

  // 5. Admin deletes created course
  await request(app)
    .delete(`/api/courses/${courseId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .expect(200);
});

test('Multer Upload: Accepts valid PNG magic bytes and rejects spoofed files', async () => {
  // Valid minimal 1x1 PNG buffer
  const validPng = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );

  const upRes = await request(app)
    .post('/api/uploads')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', validPng, { filename: 'test.png', contentType: 'image/png' })
    .expect(201);

  assert.match(upRes.body.data.public_url, /^\/uploads\/.*\.png$/);

  // Clean up test uploaded file
  const diskFile = path.resolve(
    __dirname,
    '../uploads',
    upRes.body.data.stored_name
  );
  if (fs.existsSync(diskFile)) {
    fs.unlinkSync(diskFile);
  }

  // Spoofed text buffer pretending to be image/png
  const spoofed = Buffer.from('not-an-actual-png-header-at-all');
  await request(app)
    .post('/api/uploads')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', spoofed, { filename: 'evil.png', contentType: 'image/png' })
    .expect(400);
});

test('Auth Login sets httpOnly SameSite=Lax cookie & enforces 5 req/min rate limit', async () => {
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({
      email: env.seedAdminEmail,
      password: env.seedAdminPassword,
    })
    .expect(200);

  const setCookie = loginRes.headers['set-cookie']?.[0] || '';
  assert.match(setCookie, /vph_token=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);

  // Exhaust remaining 4 requests in the 5 req/min window, then verify 6th returns 429
  for (let i = 0; i < 4; i += 1) {
    await request(app)
      .post('/api/auth/login')
      .send({ email: env.seedAdminEmail, password: 'wrongpassword' });
  }

  const rateLimited = await request(app)
    .post('/api/auth/login')
    .send({ email: env.seedAdminEmail, password: 'wrongpassword' })
    .expect(429);

  assert.equal(rateLimited.body.error.code, 'TOO_MANY_AUTH_REQUESTS');
});
