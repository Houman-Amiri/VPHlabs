const { prepareStmt, getDb } = require('./_stmtCache');

const CONTENT_COLUMNS = [
  'slug',
  'label_fa',
  'label_en',
  'architecture_fa',
  'architecture_en',
  'impact_fa',
  'impact_en',
  'deployment_fa',
  'deployment_en',
  'recommended_slug',
  'recommended_name_fa',
  'recommended_name_en',
  'product_url',
  'product_cta_fa',
  'product_cta_en',
  'consultation_url_fa',
  'consultation_url_en',
  'consultation_cta_fa',
  'consultation_cta_en',
  'icon_name',
  'sort_order',
  'is_active',
];

function hydrateSector(row) {
  if (!row) return null;
  return {
    ...row,
    is_active: Boolean(row.is_active),
    has_html:
      row.has_html === undefined
        ? Boolean(row.html_content)
        : Boolean(row.has_html),
  };
}

const PUBLIC_COLUMNS = `
  id, slug, label_fa, label_en,
  architecture_fa, architecture_en,
  impact_fa, impact_en,
  deployment_fa, deployment_en,
  recommended_slug, recommended_name_fa, recommended_name_en,
  product_url, product_cta_fa, product_cta_en,
  consultation_url_fa, consultation_url_en,
  consultation_cta_fa, consultation_cta_en,
  icon_name, sort_order, is_active,
  file_name, size_bytes, created_at, updated_at,
  CASE WHEN html_content IS NULL THEN 0 ELSE 1 END AS has_html
`;

const liveInteractionSectorRepository = {
  findAll({ activeOnly = true, includeHtml = true } = {}) {
    const columns = includeHtml ? '*' : PUBLIC_COLUMNS;
    const sql = activeOnly
      ? `SELECT ${columns} FROM live_interaction_sectors WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`
      : `SELECT ${columns} FROM live_interaction_sectors ORDER BY sort_order ASC, id ASC`;
    return prepareStmt(sql).all().map(hydrateSector);
  },

  findHtml(id, { activeOnly = true } = {}) {
    const sql = activeOnly
      ? 'SELECT id, html_content, file_name, size_bytes FROM live_interaction_sectors WHERE id = ? AND is_active = 1'
      : 'SELECT id, html_content, file_name, size_bytes FROM live_interaction_sectors WHERE id = ?';
    return prepareStmt(sql).get(Number(id)) || null;
  },

  findById(id) {
    return hydrateSector(
      prepareStmt('SELECT * FROM live_interaction_sectors WHERE id = ?').get(
        Number(id)
      )
    );
  },

  findBySlug(slug) {
    return hydrateSector(
      prepareStmt('SELECT * FROM live_interaction_sectors WHERE slug = ?').get(
        String(slug)
      )
    );
  },

  create(entry) {
    const columns = CONTENT_COLUMNS.join(', ');
    const values = CONTENT_COLUMNS.map((column) => `@${column}`).join(', ');
    const result = prepareStmt(
      `INSERT INTO live_interaction_sectors (${columns}) VALUES (${values})`
    ).run({
      ...entry,
      label_en: entry.label_en || '',
      architecture_fa: entry.architecture_fa || '',
      architecture_en: entry.architecture_en || '',
      impact_fa: entry.impact_fa || '',
      impact_en: entry.impact_en || '',
      deployment_fa: entry.deployment_fa || '',
      deployment_en: entry.deployment_en || '',
      recommended_slug: entry.recommended_slug || '',
      recommended_name_fa: entry.recommended_name_fa || '',
      recommended_name_en: entry.recommended_name_en || '',
      product_url: entry.product_url || '',
      product_cta_fa: entry.product_cta_fa || '',
      product_cta_en: entry.product_cta_en || '',
      consultation_url_fa: entry.consultation_url_fa || '',
      consultation_url_en: entry.consultation_url_en || '',
      consultation_cta_fa: entry.consultation_cta_fa || '',
      consultation_cta_en: entry.consultation_cta_en || '',
      icon_name: entry.icon_name || 'Building2',
      sort_order: Number(entry.sort_order) || 0,
      is_active: entry.is_active === false ? 0 : 1,
    });
    return this.findById(result.lastInsertRowid);
  },

  update(id, entry) {
    const existing = this.findById(id);
    if (!existing) return null;

    prepareStmt(`
      UPDATE live_interaction_sectors SET
        slug = @slug,
        label_fa = @label_fa,
        label_en = @label_en,
        architecture_fa = @architecture_fa,
        architecture_en = @architecture_en,
        impact_fa = @impact_fa,
        impact_en = @impact_en,
        deployment_fa = @deployment_fa,
        deployment_en = @deployment_en,
        recommended_slug = @recommended_slug,
        recommended_name_fa = @recommended_name_fa,
        recommended_name_en = @recommended_name_en,
        product_url = @product_url,
        product_cta_fa = @product_cta_fa,
        product_cta_en = @product_cta_en,
        consultation_url_fa = @consultation_url_fa,
        consultation_url_en = @consultation_url_en,
        consultation_cta_fa = @consultation_cta_fa,
        consultation_cta_en = @consultation_cta_en,
        icon_name = @icon_name,
        sort_order = @sort_order,
        is_active = @is_active,
        updated_at = datetime('now')
      WHERE id = @id
    `).run({
      id: Number(id),
      slug: entry.slug ?? existing.slug,
      label_fa: entry.label_fa ?? existing.label_fa,
      label_en: entry.label_en ?? existing.label_en,
      architecture_fa: entry.architecture_fa ?? existing.architecture_fa,
      architecture_en: entry.architecture_en ?? existing.architecture_en,
      impact_fa: entry.impact_fa ?? existing.impact_fa,
      impact_en: entry.impact_en ?? existing.impact_en,
      deployment_fa: entry.deployment_fa ?? existing.deployment_fa,
      deployment_en: entry.deployment_en ?? existing.deployment_en,
      recommended_slug: entry.recommended_slug ?? existing.recommended_slug,
      recommended_name_fa: entry.recommended_name_fa ?? existing.recommended_name_fa,
      recommended_name_en: entry.recommended_name_en ?? existing.recommended_name_en,
      product_url: entry.product_url ?? existing.product_url,
      product_cta_fa: entry.product_cta_fa ?? existing.product_cta_fa,
      product_cta_en: entry.product_cta_en ?? existing.product_cta_en,
      consultation_url_fa: entry.consultation_url_fa ?? existing.consultation_url_fa,
      consultation_url_en: entry.consultation_url_en ?? existing.consultation_url_en,
      consultation_cta_fa: entry.consultation_cta_fa ?? existing.consultation_cta_fa,
      consultation_cta_en: entry.consultation_cta_en ?? existing.consultation_cta_en,
      icon_name: entry.icon_name ?? existing.icon_name,
      sort_order:
        entry.sort_order !== undefined
          ? Number(entry.sort_order)
          : existing.sort_order,
      is_active:
        entry.is_active !== undefined
          ? entry.is_active
            ? 1
            : 0
          : existing.is_active
          ? 1
          : 0,
    });

    return this.findById(id);
  },

  remove(id) {
    return prepareStmt('DELETE FROM live_interaction_sectors WHERE id = ?').run(
      Number(id)
    ).changes;
  },

  saveHtml(id, { html_content, file_name, size_bytes }) {
    const result = prepareStmt(`
      UPDATE live_interaction_sectors SET
        html_content = @html_content,
        file_name = @file_name,
        size_bytes = @size_bytes,
        updated_at = datetime('now')
      WHERE id = @id
    `).run({
      id: Number(id),
      html_content,
      file_name,
      size_bytes,
    });
    return result.changes ? this.findById(id) : null;
  },

  removeHtml(id) {
    const result = prepareStmt(`
      UPDATE live_interaction_sectors SET
        html_content = NULL,
        file_name = NULL,
        size_bytes = NULL,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(Number(id));
    return result.changes ? this.findById(id) : null;
  },

  seedEntryOnce(entry, seedKey) {
    const db = getDb();
    const seedOnce = db.transaction((item) => {
      const existingMarker = prepareStmt(
        'SELECT seed_key FROM application_seed_markers WHERE seed_key = ?'
      ).get(seedKey);
      if (existingMarker) return 0;

      const existingSector = prepareStmt(
        'SELECT id FROM live_interaction_sectors WHERE slug = ?'
      ).get(item.slug);
      let inserted = 0;
      if (!existingSector) {
        const created = this.create(item);
        const savedHtml = this.saveHtml(created.id, {
          html_content: item.html_content,
          file_name: item.file_name,
          size_bytes: item.size_bytes,
        });
        if (!savedHtml) {
          throw new Error(`Unable to seed HTML preview for sector "${item.slug}".`);
        }
        inserted = 1;
      }

      prepareStmt(
        'INSERT OR IGNORE INTO application_seed_markers (seed_key) VALUES (?)'
      ).run(seedKey);
      return inserted;
    });

    return seedOnce(entry);
  },

  seedHtmlOnce(slug, html, seedKey) {
    const db = getDb();
    const seedOnce = db.transaction((item) => {
      const existingMarker = prepareStmt(
        'SELECT seed_key FROM application_seed_markers WHERE seed_key = ?'
      ).get(seedKey);
      if (existingMarker) return 0;

      const existingSector = prepareStmt(
        'SELECT id, html_content FROM live_interaction_sectors WHERE slug = ?'
      ).get(item.slug);
      if (!existingSector) return 0;

      let saved = 0;
      if (!existingSector.html_content) {
        const savedHtml = this.saveHtml(existingSector.id, item.html);
        if (!savedHtml) {
          throw new Error(`Unable to seed HTML preview for sector "${item.slug}".`);
        }
        saved = 1;
      }

      prepareStmt(
        'INSERT OR IGNORE INTO application_seed_markers (seed_key) VALUES (?)'
      ).run(seedKey);
      return saved;
    });

    return seedOnce({ slug, html });
  },

  seedInitial(entries) {
    const db = getDb();
    const seedKey = 'live-interaction-sectors-v1';
    const insertIgnore = prepareStmt(`
      INSERT OR IGNORE INTO live_interaction_sectors (
        slug, label_fa, label_en, architecture_fa, architecture_en,
        impact_fa, impact_en, deployment_fa, deployment_en,
        recommended_slug, recommended_name_fa, recommended_name_en,
        product_url, product_cta_fa, product_cta_en,
        consultation_url_fa, consultation_url_en,
        consultation_cta_fa, consultation_cta_en,
        icon_name, sort_order, is_active
      ) VALUES (
        @slug, @label_fa, @label_en, @architecture_fa, @architecture_en,
        @impact_fa, @impact_en, @deployment_fa, @deployment_en,
        @recommended_slug, @recommended_name_fa, @recommended_name_en,
        @product_url, @product_cta_fa, @product_cta_en,
        @consultation_url_fa, @consultation_url_en,
        @consultation_cta_fa, @consultation_cta_en,
        @icon_name, @sort_order, @is_active
      )
    `);
    const seedOnce = db.transaction((items) => {
      const existingMarker = prepareStmt(
        'SELECT seed_key FROM application_seed_markers WHERE seed_key = ?'
      ).get(seedKey);
      if (existingMarker) return 0;

      const existingSectors = prepareStmt(
        'SELECT COUNT(*) AS total FROM live_interaction_sectors'
      ).get().total;
      let inserted = 0;
      if (existingSectors === 0) {
        for (const item of items) {
          const result = insertIgnore.run({
            ...item,
            label_en: item.label_en || '',
            architecture_fa: item.architecture_fa || '',
            architecture_en: item.architecture_en || '',
            impact_fa: item.impact_fa || '',
            impact_en: item.impact_en || '',
            deployment_fa: item.deployment_fa || '',
            deployment_en: item.deployment_en || '',
            recommended_slug: item.recommended_slug || '',
            recommended_name_fa: item.recommended_name_fa || '',
            recommended_name_en: item.recommended_name_en || '',
            product_url: item.product_url || '',
            product_cta_fa: item.product_cta_fa || '',
            product_cta_en: item.product_cta_en || '',
            consultation_url_fa: item.consultation_url_fa || '',
            consultation_url_en: item.consultation_url_en || '',
            consultation_cta_fa: item.consultation_cta_fa || '',
            consultation_cta_en: item.consultation_cta_en || '',
            icon_name: item.icon_name || 'Building2',
            sort_order: Number(item.sort_order) || 0,
            is_active: item.is_active === false ? 0 : 1,
          });
          inserted += result.changes;
        }
      }

      prepareStmt(
        'INSERT OR IGNORE INTO application_seed_markers (seed_key) VALUES (?)'
      ).run(seedKey);
      return inserted;
    });
    return seedOnce(entries);
  },
};

module.exports = liveInteractionSectorRepository;
