const Database = require('better-sqlite3');
const { DB_PATH } = require('./config');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.prepare(`
  CREATE TABLE IF NOT EXISTS members(
    user_id INTEGER PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    phone TEXT,
    granted_at INTEGER,
    last_check INTEGER,
    status TEXT DEFAULT 'pending' -- pending | active | removed
  )
`).run();

module.exports = { db };
