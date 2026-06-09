const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

function calcRR(direction, entry, stop, tp) {
  if (!entry || !stop || !tp) return null;
  if (direction === 'long') {
    const risk = entry - stop;
    const reward = tp - entry;
    if (risk <= 0) return null;
    return Math.round((reward / risk) * 100) / 100;
  } else {
    const risk = stop - entry;
    const reward = entry - tp;
    if (risk <= 0) return null;
    return Math.round((reward / risk) * 100) / 100;
  }
}

function suggestSession(entryTime) {
  if (!entryTime) return 'Other';
  const date = new Date(entryTime);
  const hour = date.getUTCHours();
  // Overlap: London+NY 13-16, London+Asian 07-08
  if (hour >= 13 && hour < 16) return 'New York'; // London/NY overlap — call NY
  if (hour >= 7 && hour < 8) return 'London';     // Asian/London overlap — call London
  if (hour >= 0 && hour < 7) return 'Asian';
  if (hour >= 8 && hour < 13) return 'London';
  if (hour >= 16 && hour < 22) return 'New York';
  return 'Other';
}

// GET all trades (with optional filters)
router.get('/', (req, res) => {
  const db = getDb();
  const { account_id, pair, session, setup_type, outcome, emotional_state, from, to } = req.query;

  let sql = 'SELECT t.*, a.name as account_name FROM trades t JOIN accounts a ON t.account_id = a.id WHERE 1=1';
  const params = [];

  if (account_id) { sql += ' AND t.account_id = ?'; params.push(account_id); }
  if (pair) { sql += ' AND t.pair LIKE ?'; params.push(`%${pair}%`); }
  if (session) { sql += ' AND t.session = ?'; params.push(session); }
  if (setup_type) { sql += ' AND t.setup_type LIKE ?'; params.push(`%${setup_type}%`); }
  if (outcome) { sql += ' AND t.outcome = ?'; params.push(outcome); }
  if (emotional_state) { sql += ' AND t.emotional_state = ?'; params.push(emotional_state); }
  if (from) { sql += ' AND t.entry_time >= ?'; params.push(from); }
  if (to) { sql += ' AND t.entry_time <= ?'; params.push(to); }

  sql += ' ORDER BY t.entry_time DESC';

  const trades = db.prepare(sql).all(...params);
  res.json(trades);
});

// GET setup types for autocomplete
router.get('/setup-types', (req, res) => {
  const db = getDb();
  const types = db.prepare('SELECT DISTINCT setup_type FROM trades WHERE setup_type IS NOT NULL AND setup_type != "" ORDER BY setup_type').all();
  res.json(types.map(t => t.setup_type));
});

// GET single trade
router.get('/:id', (req, res) => {
  const db = getDb();
  const trade = db.prepare('SELECT t.*, a.name as account_name FROM trades t JOIN accounts a ON t.account_id = a.id WHERE t.id = ?').get(req.params.id);
  if (!trade) return res.status(404).json({ error: 'Trade not found' });
  res.json(trade);
});

// POST create trade
router.post('/', (req, res) => {
  const db = getDb();
  const {
    account_id, pair, direction, setup_type, entry_price, exit_price,
    stop_loss, take_profit, lot_size, outcome, pnl, session,
    entry_time, exit_time, journal_notes, emotional_state,
  } = req.body;

  if (!account_id || !pair || !direction || !entry_price) {
    return res.status(400).json({ error: 'account_id, pair, direction, entry_price are required' });
  }

  const rr_ratio = calcRR(direction, Number(entry_price), Number(stop_loss), Number(take_profit));
  const resolvedSession = session || suggestSession(entry_time);

  const stmt = db.prepare(`
    INSERT INTO trades (account_id, pair, direction, setup_type, entry_price, exit_price,
      stop_loss, take_profit, lot_size, outcome, pnl, rr_ratio, session,
      entry_time, exit_time, journal_notes, emotional_state)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    account_id, pair.toUpperCase(), direction, setup_type || null,
    entry_price, exit_price || null, stop_loss || null, take_profit || null,
    lot_size || 0.01, outcome || null, pnl || 0, rr_ratio,
    resolvedSession, entry_time || null, exit_time || null,
    journal_notes || null, emotional_state || null,
  );

  const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(trade);
});

// PUT update trade
router.put('/:id', (req, res) => {
  const db = getDb();
  const {
    pair, direction, setup_type, entry_price, exit_price,
    stop_loss, take_profit, lot_size, outcome, pnl, session,
    entry_time, exit_time, journal_notes, emotional_state,
  } = req.body;

  const rr_ratio = calcRR(direction, Number(entry_price), Number(stop_loss), Number(take_profit));
  const resolvedSession = session || suggestSession(entry_time);

  db.prepare(`
    UPDATE trades SET pair=?, direction=?, setup_type=?, entry_price=?, exit_price=?,
      stop_loss=?, take_profit=?, lot_size=?, outcome=?, pnl=?, rr_ratio=?, session=?,
      entry_time=?, exit_time=?, journal_notes=?, emotional_state=?
    WHERE id=?
  `).run(
    pair, direction, setup_type, entry_price, exit_price,
    stop_loss, take_profit, lot_size, outcome, pnl, rr_ratio, resolvedSession,
    entry_time, exit_time, journal_notes, emotional_state,
    req.params.id,
  );

  const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(req.params.id);
  res.json(trade);
});

// DELETE trade
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM trades WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET suggest session from entry time
router.post('/suggest-session', (req, res) => {
  const { entry_time } = req.body;
  res.json({ session: suggestSession(entry_time) });
});

module.exports = router;
