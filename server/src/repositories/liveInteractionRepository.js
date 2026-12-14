const { prepareStmt } = require('./_stmtCache');

const liveInteractionRepository = {
  findCurrent() {
    return (
      prepareStmt('SELECT * FROM live_interactions WHERE id = 1').get() || null
    );
  },

  findCurrentMetadata() {
    return (
      prepareStmt(
        'SELECT id, file_name, size_bytes, updated_at FROM live_interactions WHERE id = 1'
      ).get() || null
    );
  },

  save({ file_name, html_content, size_bytes }) {
    prepareStmt(`
      INSERT INTO live_interactions (id, file_name, html_content, size_bytes, updated_at)
      VALUES (1, @file_name, @html_content, @size_bytes, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        file_name = excluded.file_name,
        html_content = excluded.html_content,
        size_bytes = excluded.size_bytes,
        updated_at = datetime('now')
    `).run({ file_name, html_content, size_bytes });

    return this.findCurrent();
  },

  remove() {
    return prepareStmt('DELETE FROM live_interactions WHERE id = 1').run().changes;
  },
};

module.exports = liveInteractionRepository;
