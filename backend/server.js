require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { getDb } = require('./database');

// Init DB on startup
getDb();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/trades', require('./routes/trades'));
app.use('/api/ai', require('./routes/ai'));

// Dashboard stats endpoint
app.get('/api/stats', (req, res) => {
  const db = getDb();
  const accounts = db.prepare('SELECT * FROM accounts').all();
  const trades = db.prepare('SELECT * FROM trades').all();

  const combinedBalance = accounts.reduce((s, a) => s + (a.current_balance || 0), 0);
  const completedTrades = trades.filter(t => t.outcome);
  const wins = completedTrades.filter(t => t.outcome === 'win').length;
  const winRate = completedTrades.length ? (wins / completedTrades.length) * 100 : 0;
  const totalPnl = trades.reduce((s, t) => s + (t.pnl || 0), 0);
  const rrValues = trades.filter(t => t.rr_ratio > 0).map(t => t.rr_ratio);
  const avgRR = rrValues.length ? rrValues.reduce((s, v) => s + v, 0) / rrValues.length : 0;

  // Session breakdown
  const sessions = ['London', 'New York', 'Asian', 'Other'];
  const sessionStats = sessions.map(session => {
    const sessionTrades = completedTrades.filter(t => t.session === session);
    const sessionWins = sessionTrades.filter(t => t.outcome === 'win').length;
    return {
      session,
      total: sessionTrades.length,
      wins: sessionWins,
      losses: sessionTrades.filter(t => t.outcome === 'loss').length,
      win_rate: sessionTrades.length ? Math.round((sessionWins / sessionTrades.length) * 1000) / 10 : 0,
    };
  });

  // Setup performance
  const setupMap = {};
  for (const t of completedTrades) {
    if (!t.setup_type) continue;
    if (!setupMap[t.setup_type]) setupMap[t.setup_type] = { wins: 0, total: 0, rr: [] };
    setupMap[t.setup_type].total++;
    if (t.outcome === 'win') setupMap[t.setup_type].wins++;
    if (t.rr_ratio > 0) setupMap[t.setup_type].rr.push(t.rr_ratio);
  }
  const setupStats = Object.entries(setupMap).map(([name, data]) => ({
    setup_type: name,
    total: data.total,
    wins: data.wins,
    win_rate: Math.round((data.wins / data.total) * 1000) / 10,
    avg_rr: data.rr.length ? Math.round(data.rr.reduce((s, v) => s + v, 0) / data.rr.length * 100) / 100 : 0,
  })).sort((a, b) => b.total - a.total);

  // Cumulative PnL over time
  const sortedTrades = [...trades].filter(t => t.entry_time && t.pnl != null).sort((a, b) => new Date(a.entry_time) - new Date(b.entry_time));
  let cumulative = 0;
  const pnlTimeline = sortedTrades.map(t => {
    cumulative += t.pnl || 0;
    return {
      date: t.entry_time.split(' ')[0],
      cumulative_pnl: Math.round(cumulative * 100) / 100,
      pnl: t.pnl,
      pair: t.pair,
      account_id: t.account_id,
    };
  });

  // Recent 5 trades
  const recentTrades = db.prepare(`
    SELECT t.*, a.name as account_name
    FROM trades t JOIN accounts a ON t.account_id = a.id
    ORDER BY t.entry_time DESC LIMIT 5
  `).all();

  res.json({
    total_accounts: accounts.length,
    combined_balance: Math.round(combinedBalance * 100) / 100,
    overall_win_rate: Math.round(winRate * 10) / 10,
    total_pnl: Math.round(totalPnl * 100) / 100,
    avg_rr: Math.round(avgRR * 100) / 100,
    total_trades: trades.length,
    session_stats: sessionStats,
    setup_stats: setupStats,
    pnl_timeline: pnlTimeline,
    recent_trades: recentTrades,
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Trader Hub API running on http://localhost:${PORT}`);
});
