-- =============================================================================
-- Migration 009: Canonicalize VIRA DocMind naming and slugs
-- =============================================================================

-- Keep the existing product row and its relationships while changing its public slug.
UPDATE products
SET slug = 'vira-docmind',
    title_fa = replace(title_fa, 'DocMind AI', 'DocMind'),
    title_en = replace(title_en, 'DocMind AI', 'DocMind'),
    summary_fa = replace(summary_fa, 'DocMind AI', 'DocMind'),
    summary_en = replace(summary_en, 'DocMind AI', 'DocMind'),
    description_fa = replace(description_fa, 'DocMind AI', 'DocMind'),
    description_en = replace(description_en, 'DocMind AI', 'DocMind'),
    badge = replace(badge, 'DocMind AI', 'DocMind'),
    badge_en = replace(badge_en, 'DocMind AI', 'DocMind'),
    features_json = replace(features_json, 'DocMind AI', 'DocMind'),
    features_en_json = replace(features_en_json, 'DocMind AI', 'DocMind'),
    updated_at = datetime('now')
WHERE slug IN ('vira-docmind-ai', 'vira-docmind')
   OR instr(title_fa, 'DocMind AI') > 0
   OR instr(title_en, 'DocMind AI') > 0
   OR instr(summary_fa, 'DocMind AI') > 0
   OR instr(summary_en, 'DocMind AI') > 0
   OR instr(description_fa, 'DocMind AI') > 0
   OR instr(description_en, 'DocMind AI') > 0
   OR instr(badge, 'DocMind AI') > 0
   OR instr(badge_en, 'DocMind AI') > 0
   OR instr(features_json, 'DocMind AI') > 0
   OR instr(features_en_json, 'DocMind AI') > 0;

-- The government sector recommends DocMind too, so update every stored link/name
-- as well as the dedicated interactive-demo sector slug.
UPDATE live_interaction_sectors
SET slug = CASE WHEN slug = 'docmind-ai' THEN 'docmind' ELSE slug END,
    label_fa = replace(label_fa, 'DocMind AI', 'DocMind'),
    label_en = replace(label_en, 'DocMind AI', 'DocMind'),
    architecture_fa = replace(architecture_fa, 'DocMind AI', 'DocMind'),
    architecture_en = replace(architecture_en, 'DocMind AI', 'DocMind'),
    impact_fa = replace(impact_fa, 'DocMind AI', 'DocMind'),
    impact_en = replace(impact_en, 'DocMind AI', 'DocMind'),
    deployment_fa = replace(deployment_fa, 'DocMind AI', 'DocMind'),
    deployment_en = replace(deployment_en, 'DocMind AI', 'DocMind'),
    recommended_slug = CASE
      WHEN recommended_slug = 'vira-docmind-ai' THEN 'vira-docmind'
      ELSE recommended_slug
    END,
    recommended_name_fa = replace(recommended_name_fa, 'DocMind AI', 'DocMind'),
    recommended_name_en = replace(recommended_name_en, 'DocMind AI', 'DocMind'),
    product_url = replace(product_url, '/products/vira-docmind-ai', '/products/vira-docmind'),
    consultation_url_fa = replace(
      replace(consultation_url_fa, 'DocMind%20AI', 'DocMind'),
      'DocMind AI',
      'DocMind'
    ),
    consultation_url_en = replace(consultation_url_en, 'DocMind AI', 'DocMind'),
    updated_at = datetime('now')
WHERE slug IN ('docmind-ai', 'docmind')
   OR recommended_slug IN ('vira-docmind-ai', 'vira-docmind')
   OR instr(product_url, '/products/vira-docmind-ai') > 0
   OR instr(label_fa, 'DocMind AI') > 0
   OR instr(label_en, 'DocMind AI') > 0
   OR instr(architecture_fa, 'DocMind AI') > 0
   OR instr(architecture_en, 'DocMind AI') > 0
   OR instr(impact_fa, 'DocMind AI') > 0
   OR instr(impact_en, 'DocMind AI') > 0
   OR instr(deployment_fa, 'DocMind AI') > 0
   OR instr(deployment_en, 'DocMind AI') > 0
   OR instr(recommended_name_fa, 'DocMind AI') > 0
   OR instr(recommended_name_en, 'DocMind AI') > 0
   OR instr(consultation_url_fa, 'DocMind AI') > 0
   OR instr(consultation_url_fa, 'DocMind%20AI') > 0
   OR instr(consultation_url_en, 'DocMind AI') > 0;
