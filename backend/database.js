const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'trader_hub.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      broker TEXT,
      account_type TEXT DEFAULT 'live' CHECK(account_type IN ('live','demo','funded')),
      starting_balance REAL NOT NULL DEFAULT 0,
      current_balance REAL NOT NULL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      pair TEXT NOT NULL,
      direction TEXT NOT NULL CHECK(direction IN ('long','short')),
      setup_type TEXT,
      entry_price REAL NOT NULL,
      exit_price REAL,
      stop_loss REAL,
      take_profit REAL,
      lot_size REAL DEFAULT 0.01,
      outcome TEXT CHECK(outcome IN ('win','loss','breakeven')),
      pnl REAL DEFAULT 0,
      rr_ratio REAL,
      session TEXT CHECK(session IN ('Asian','London','New York','Other')),
      entry_time TEXT,
      exit_time TEXT,
      journal_notes TEXT,
      emotional_state TEXT CHECK(emotional_state IN ('Calm','Confident','Anxious','Revenge','Bored','FOMO')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_type TEXT DEFAULT 'full_analysis',
      generated_at TEXT DEFAULT (datetime('now')),
      content TEXT NOT NULL,
      trades_analysed_count INTEGER DEFAULT 0
    );
  `);
}

module.exports = { getDb };
