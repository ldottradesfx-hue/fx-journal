const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');
const { getDb } = require('../database');

// GET all reports
router.get('/', (req, res) => {
  const db = getDb();
  const reports = db.prepare('SELECT * FROM ai_reports ORDER BY generated_at DESC').all();
  res.json(reports);
});

// GET single report
router.get('/:id', (req, res) => {
  const db = getDb();
  const report = db.prepare('SELECT * FROM ai_reports WHERE id = ?').get(req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  res.json(report);
});

// POST generate new report
router.post('/generate', async (req, res) => {
  const db = getDb();

  const trades = db.prepare(`
    SELECT t.*, a.name as account_name, a.broker, a.account_type
    FROM trades t
    JOIN accounts a ON t.account_id = a.id
    ORDER BY t.entry_time ASC
  `).all();

  if (trades.length === 0) {
    return res.status(400).json({ error: 'No trades found to analyse.' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    return res.status(400).json({ error: 'ANTHROPIC_API_KEY is not configured in .env file.' });
  }

  const client = new Anthropic({ apiKey });

  const tradeData = trades.map(t => ({
    id: t.id,
    account: t.account_name,
    pair: t.pair,
    direction: t.direction,
    setup_type: t.setup_type,
    entry_price: t.entry_price,
    exit_price: t.exit_price,
    stop_loss: t.stop_loss,
    take_profit: t.take_profit,
    lot_size: t.lot_size,
    outcome: t.outcome,
    pnl: t.pnl,
    rr_ratio: t.rr_ratio,
    session: t.session,
    entry_time: t.entry_time,
    exit_time: t.exit_time,
    journal_notes: t.journal_notes,
    emotional_state: t.emotional_state,
  }));

  const prompt = `You are an expert forex trading coach analysing a trader's journal data.

Here is the trader's full trade history in JSON: ${JSON.stringify(tradeData, null, 2)}

Analyse this data and produce a structured report covering:

1. **Pattern Recognition** — Identify patterns in when the trader performs best and worst. Look at: time of day, trading session, day of week, currency pairs. Be specific with numbers.

2. **Setup Performance** — Break down win rate and average R:R by setup type. Which setups are working? Which aren't? What should the trader focus on or cut?

3. **Emotional State Analysis** — Cross-reference emotional state with trade outcomes. Are there patterns? When should this trader NOT be trading based on their emotional data?

4. **Key Observations** — 3-5 bullet points of the most important things this trader needs to know right now.

5. **Action Points** — 3 specific, concrete changes this trader should make based on the data. Not generic advice. Data-driven recommendations only.

Format the response in clean markdown. Be direct. No fluff.`;

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = message.content[0].text;

    const saved = db.prepare(`
      INSERT INTO ai_reports (report_type, content, trades_analysed_count)
      VALUES (?, ?, ?)
    `).run('full_analysis', content, trades.length);

    const report = db.prepare('SELECT * FROM ai_reports WHERE id = ?').get(saved.lastInsertRowid);
    res.json(report);
  } catch (err) {
    console.error('Claude API error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate report' });
  }
});

// DELETE report
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM ai_reports WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
