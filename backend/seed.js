require('dotenv').config();
const { getDb } = require('./database');

const db = getDb();

// Only seed if the database is empty
const existing = db.prepare('SELECT COUNT(*) as count FROM accounts').get();
if (existing.count > 0) {
  console.log('Database already has data — skipping seed.');
  process.exit(0);
}

console.log('Empty database detected — seeding sample data...');

// Insert accounts
const insertAccount = db.prepare(`
  INSERT INTO accounts (name, broker, account_type, starting_balance, current_balance, currency)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const acc1 = insertAccount.run('Primary Live', 'FTMO', 'funded', 10000, 11340, 'USD');
const acc2 = insertAccount.run('Practice Account', 'IC Markets', 'demo', 5000, 4670, 'USD');

const a1 = acc1.lastInsertRowid;
const a2 = acc2.lastInsertRowid;

// Insert trades
const insertTrade = db.prepare(`
  INSERT INTO trades (account_id, pair, direction, setup_type, entry_price, exit_price,
    stop_loss, take_profit, lot_size, outcome, pnl, rr_ratio, session,
    entry_time, exit_time, journal_notes, emotional_state)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const trades = [
  // Account 1 trades
  [a1, 'GBPUSD', 'long', 'London Breakout', 1.27150, 1.27650, 1.26900, 1.27900,
   0.5, 'win', 250, 2.0, 'London', '2025-06-02 08:15:00', '2025-06-02 11:30:00',
   'Clean break of London open high. Waited for the 15m candle close above. Took partials at 1:1. Held runner to TP. Good execution.',
   'Calm'],

  [a1, 'EURUSD', 'short', 'Liquidity Grab', 1.08920, 1.08520, 1.09150, 1.08300,
   0.3, 'win', 180, 2.2, 'London', '2025-06-03 09:45:00', '2025-06-03 13:00:00',
   'Price swept the Asian high liquidity at 1.0915 then reversed hard. Entered on the engulfing 5m candle. Classic sweep and reverse.',
   'Confident'],

  [a1, 'USDJPY', 'long', 'NY Open Momentum', 157.420, 157.080, 157.200, 158.000,
   0.2, 'loss', -110, -1.1, 'New York', '2025-06-04 13:30:00', '2025-06-04 15:00:00',
   'Entered too early before the NY open print. Should have waited for the first 15m candle close. Got stopped out by the initial spike. Lesson: patience.',
   'Anxious'],

  [a1, 'GBPJPY', 'short', 'Liquidity Grab', 198.540, 198.040, 198.900, 197.600,
   0.25, 'win', 312, 2.5, 'London', '2025-06-05 10:00:00', '2025-06-05 14:30:00',
   'Beautiful setup. Price ran stops above the previous day high, then supply zone rejection. Entered on confirmation with tight stop above the wick.',
   'Confident'],

  [a1, 'EURUSD', 'long', 'Asian Range Breakout', 1.08450, 1.08380, 1.08300, 1.08700,
   0.2, 'loss', -70, -0.75, 'Asian', '2025-06-06 03:30:00', '2025-06-06 05:15:00',
   'Traded the Asian session when I should not have been awake. Tired, made a mistake with my lot size calculation. Breakout faded back into range.',
   'Bored'],

  [a1, 'XAUUSD', 'long', 'Trend Continuation', 2342.50, 2358.00, 2335.00, 2365.00,
   0.1, 'win', 155, 2.07, 'New York', '2025-06-07 14:00:00', '2025-06-07 18:30:00',
   'Gold trending strongly. Bought the retest of the breakout level. Let it run. Closed before the end of NY session as planned.',
   'Calm'],

  [a1, 'GBPUSD', 'short', 'London Breakout', 1.27380, 1.27380, 1.27600, 1.26900,
   0.3, 'breakeven', 0, 0, 'London', '2025-06-09 08:00:00', '2025-06-09 09:30:00',
   'Hit breakeven stop after initial move. Not frustrated — the setup was valid, just did not follow through. Moved stop to BE at 1:1 as planned.',
   'Calm'],

  [a1, 'USDJPY', 'short', 'Liquidity Grab', 157.850, 157.150, 158.200, 156.800,
   0.2, 'win', 280, 2.0, 'New York', '2025-06-10 13:15:00', '2025-06-10 17:00:00',
   'NFP week volatility. Grabbed liquidity above the weekly high. Nice institutional reversal pattern. Held the full trade to TP.',
   'Confident'],

  // Account 2 trades
  [a2, 'EURUSD', 'long', 'London Breakout', 1.08610, 1.08780, 1.08450, 1.08900,
   1.0, 'win', 170, 1.06, 'London', '2025-06-02 07:30:00', '2025-06-02 10:00:00',
   'Practice account. Testing London breakout strategy. Entry was slightly late but caught most of the move.',
   'Calm'],

  [a2, 'GBPUSD', 'long', 'Revenge Trade', 1.27500, 1.27200, 1.27700, 1.28000,
   2.0, 'loss', -600, -1.5, 'New York', '2025-06-03 14:00:00', '2025-06-03 14:45:00',
   'Lost a trade earlier and immediately got back in oversized. Clear revenge trade. Should have stopped for the day. This is a costly mistake I keep repeating.',
   'Revenge'],

  [a2, 'XAUUSD', 'short', 'NY Open Momentum', 2345.00, 2338.00, 2349.00, 2335.00,
   0.5, 'win', 175, 2.5, 'New York', '2025-06-04 13:30:00', '2025-06-04 16:00:00',
   'Good trade. Shorted gold into the NY open as it was rejecting from the daily resistance. Clean setup.',
   'Confident'],

  [a2, 'EURUSD', 'short', 'FOMO Entry', 1.08200, 1.08450, 1.08050, 1.07800,
   1.5, 'loss', -375, -1.67, 'London', '2025-06-05 11:00:00', '2025-06-05 12:30:00',
   'Saw EURUSD dropping and jumped in short after it had already moved 50 pips. Classic FOMO. No real setup — just chased price.',
   'FOMO'],

  [a2, 'GBPJPY', 'long', 'Asian Range Breakout', 198.100, 198.650, 197.800, 199.000,
   0.5, 'win', 275, 1.83, 'Asian', '2025-06-06 04:00:00', '2025-06-06 07:30:00',
   'Solid Asian range play. GBPJPY broke above the Asian high cleanly. Entry was good, let it run to the daily resistance target.',
   'Calm'],

  [a2, 'USDJPY', 'long', 'Trend Continuation', 157.300, 157.600, 157.000, 158.000,
   0.75, 'win', 225, 1.5, 'New York', '2025-06-07 13:45:00', '2025-06-07 16:30:00',
   'Trend continuation play on USDJPY. Higher low structure intact. Decent setup, took profit a bit early.',
   'Calm'],
];

for (const t of trades) {
  insertTrade.run(...t);
}

console.log(`Seeded ${trades.length} trades across 2 accounts.`);
