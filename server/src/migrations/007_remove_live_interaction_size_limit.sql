-- =============================================================================
-- Migration 007: Remove the 128 KiB cap from uploaded live-interaction demos
-- V.I.R.A Pardazesh Hoomaan (VPHLabs.com)
-- =============================================================================

CREATE TABLE live_interactions_unlimited (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  file_name TEXT NOT NULL,
  html_content TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO live_interactions_unlimited (
  id, file_name, html_content, size_bytes, updated_at
)
SELECT id, file_name, html_content, size_bytes, updated_at
FROM live_interactions;

DROP TABLE live_interactions;
ALTER TABLE live_interactions_unlimited RENAME TO live_interactions;
