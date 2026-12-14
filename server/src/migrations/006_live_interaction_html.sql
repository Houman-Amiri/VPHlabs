-- =============================================================================
-- Migration 006: Persistent custom HTML demo for the homepage live interaction
-- V.I.R.A Pardazesh Hoomaan (VPHLabs.com)
-- =============================================================================

CREATE TABLE IF NOT EXISTS live_interactions (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  file_name TEXT NOT NULL,
  html_content TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 131072),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
