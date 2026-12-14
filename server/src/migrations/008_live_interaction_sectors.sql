-- =============================================================================
-- Migration 008: Editable sector tabs and per-sector HTML previews
-- V.I.R.A Pardazesh Hoomaan (VPHLabs.com)
-- =============================================================================

CREATE TABLE IF NOT EXISTS live_interaction_sectors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  label_fa TEXT NOT NULL,
  label_en TEXT NOT NULL DEFAULT '',
  architecture_fa TEXT NOT NULL DEFAULT '',
  architecture_en TEXT NOT NULL DEFAULT '',
  impact_fa TEXT NOT NULL DEFAULT '',
  impact_en TEXT NOT NULL DEFAULT '',
  deployment_fa TEXT NOT NULL DEFAULT '',
  deployment_en TEXT NOT NULL DEFAULT '',
  recommended_slug TEXT NOT NULL DEFAULT '',
  recommended_name_fa TEXT NOT NULL DEFAULT '',
  recommended_name_en TEXT NOT NULL DEFAULT '',
  product_url TEXT NOT NULL DEFAULT '',
  product_cta_fa TEXT NOT NULL DEFAULT '',
  product_cta_en TEXT NOT NULL DEFAULT '',
  consultation_url_fa TEXT NOT NULL DEFAULT '',
  consultation_url_en TEXT NOT NULL DEFAULT '',
  consultation_cta_fa TEXT NOT NULL DEFAULT '',
  consultation_cta_en TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'Building2',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  html_content TEXT,
  file_name TEXT,
  size_bytes INTEGER CHECK (size_bytes IS NULL OR size_bytes >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_live_interaction_sectors_order
  ON live_interaction_sectors (is_active, sort_order, id);

-- Prevent startup seeding from recreating sectors after an administrator removes them.
CREATE TABLE IF NOT EXISTS application_seed_markers (
  seed_key TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
