const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

// GET all accounts with metrics
router.get('/', (req, res) => {
  const db = getDb();
  const accounts = db.prepare('SELECT * FROM accounts ORDER BY created_at DESC').all();

  const result = accounts.map(acc => {
    const trades = db.prepare('SELECT * FROM trades WHERE account_id = ?').all(acc.id);
    const completedTrades = trades.filter(t => t.outcome);
    const wins = completedTrades.filter(t => t.outcome === 'win').length;
    const winRate = completedTrades.length ? (wins / completedTrades.length) * 100 : 0;
    const totalPnl = trades.reduce((s, t) => s + (t.pnl || 0), 0);
    const rrValues = trades.filter(t => t.rr_ratio > 0).map(t => t.rr_ratio);
    const avgRR = rrValues.length ? rrValues.reduce((s, v) => s + v, 0) / rrValues.length : 0;

    return {
      ...acc,
      trade_count: trades.length,
      win_rate: Math.round(winRate * 10) / 10,
      total_pnl: Math.round(totalPnl * 100) / 100,
      avg_rr: Math.round(avgRR * 100) / 100,
    };
  });

  res.json(result);
});

// GET single account
router.get('/:id', (req, res) => {
  const db = getDb();
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });

  const trades = db.prepare('SELECT * FROM trades WHERE account_id = ?').all(account.id);
  const completedTrades = trades.filter(t => t.outcome);
  const wins = completedTrades.filter(t => t.outcome === 'win').length;
  const winRate = completedTrades.length ? (wins / completedTrades.length) * 100 : 0;
  const totalPnl = trades.reduce((s, t) => s + (t.pnl || 0), 0);
  const rrValues = trades.filter(t => t.rr_ratio > 0).map(t => t.rr_ratio);
  const avgRR = rrValues.length ? rrValues.reduce((s, v) => s + v, 0) / rrValues.length : 0;

  res.json({
    ...account,
    trade_count: trades.length,
    win_rate: Math.round(winRate * 10) / 10,
    total_pnl: Math.round(totalPnl * 100) / 100,
    avg_rr: Math.round(avgRR * 100) / 100,
  });
});

// POST create account
router.post('/', (req, res) => {
  const db = getDb();
  const { name, broker, account_type, starting_balance, currency } = req.body;
  if (!name || starting_balance == null) {
    return res.status(400).json({ error: 'name and starting_balance are required' });
  }
  const stmt = db.prepare(`
    INSERT INTO accounts (name, broker, account_type, starting_balance, current_balance, currency)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(name, broker || '', account_type || 'live', starting_balance, starting_balance, currency || 'USD');
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(account);
});

// PUT update account
router.put('/:id', (req, res) => {
  const db = getDb();
  const { name, broker, account_type, current_balance, currency } = req.body;
  const stmt = db.prepare(`
    UPDATE accounts SET name=?, broker=?, account_type=?, current_balance=?, currency=?
    WHERE id=?
  `);
  stmt.run(name, broker, account_type, current_balance, currency, req.params.id);
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(req.params.id);
  res.json(account);
});

// DELETE account
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM accounts WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
