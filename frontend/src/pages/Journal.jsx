import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import TradeModal from '../components/TradeModal';
import AddTradeForm from '../components/AddTradeForm';

const SESSIONS = ['Asian', 'London', 'New York', 'Other'];
const OUTCOMES = ['win', 'loss', 'breakeven'];
const EMOTIONS = ['Calm', 'Confident', 'Anxious', 'Revenge', 'Bored', 'FOMO'];

const EMOTION_BADGE = {
  Calm: 'bg-accent-green/20 text-accent-green',
  Confident: 'bg-accent-blue/20 text-accent-blue',
  Anxious: 'bg-accent-yellow/20 text-accent-yellow',
  Revenge: 'bg-accent-red/20 text-accent-red',
  Bored: 'bg-surface-4 text-muted',
  FOMO: 'bg-accent-purple/20 text-accent-purple',
};

const DEFAULT_FILTERS = {
  account_id: '', pair: '', session: '', setup_type: '', outcome: '', emotional_state: '', from: '', to: '',
};

export default function Journal() {
  const [trades, setTrades] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    axios.get('/api/accounts').then(r => setAccounts(r.data));
    loadTrades(DEFAULT_FILTERS);
  }, []);

  async function loadTrades(f) {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
    const res = await axios.get('/api/trades', { params });
    setTrades(res.data);
    setLoading(false);
  }

  const setFilter = (k, v) => {
    const next = { ...filters, [k]: v };
    setFilters(next);
    loadTrades(next);
  };

  const clearFilters = () => { setFilters(DEFAULT_FILTERS); setSearch(''); loadTrades(DEFAULT_FILTERS); };

  const handleTradeSaved = (trade) => {
    setShowAddTrade(false);
    loadTrades(filters);
  };

  const filtered = search
    ? trades.filter(t =>
        t.pair?.toLowerCase().includes(search.toLowerCase()) ||
        t.setup_type?.toLowerCase().includes(search.toLowerCase()) ||
        t.journal_notes?.toLowerCase().includes(search.toLowerCase())
      )
    : trades;

  const hasFilters = Object.values(filters).some(v => v) || search;

  const selectCls = 'bg-surface-3 border border-border text-xs text-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-accent-blue transition-colors';

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Trade Journal</h1>
          <p className="text-xs text-muted mt-0.5">{filtered.length} trade{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowAddTrade(true)}
          className="px-4 py-2 bg-accent-green text-surface-0 text-sm font-semibold rounded-lg hover:bg-accent-green/90 transition-colors">
          + Log Trade
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface-2 border border-border rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input
            className="bg-surface-3 border border-border text-xs text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-accent-blue placeholder-muted w-40"
            placeholder="Search pair, setup, notes..." value={search} onChange={e => setSearch(e.target.value)} />

          <select className={selectCls} value={filters.account_id} onChange={e => setFilter('account_id', e.target.value)}>
            <option value="">All Accounts</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>

          <select className={selectCls} value={filters.session} onChange={e => setFilter('session', e.target.value)}>
            <option value="">All Sessions</option>
            {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select className={selectCls} value={filters.outcome} onChange={e => setFilter('outcome', e.target.value)}>
            <option value="">All Outcomes</option>
            {OUTCOMES.map(o => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
          </select>

          <select className={selectCls} value={filters.emotional_state} onChange={e => setFilter('emotional_state', e.target.value)}>
            <option value="">All Emotions</option>
            {EMOTIONS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>

          <input type="date" className={selectCls} value={filters.from} onChange={e => setFilter('from', e.target.value)} title="From date" />
          <input type="date" className={selectCls} value={filters.to} onChange={e => setFilter('to', e.target.value)} title="To date" />

          {hasFilters && (
            <button onClick={clearFilters} className="text-xs text-muted hover:text-accent-red transition-colors px-2">
              Clear ×
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-2 border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-muted text-sm animate-pulse">Loading trades...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <p className="text-muted text-sm">No trades match your filters.</p>
            {hasFilters && <button onClick={clearFilters} className="text-xs text-accent-blue hover:underline">Clear filters</button>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border">
                <tr className="text-muted">
                  {['Pair','Dir','Account','Setup','Session','Entry','Exit','R:R','P&L','Outcome','Emotion','Date'].map(h => (
                    <th key={h} className={`px-4 py-3 font-normal ${h === 'Pair' ? 'text-left' : 'text-right'} whitespace-nowrap`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(t => (
                  <tr key={t.id} onClick={() => setSelectedTrade(t)}
                    className="hover:bg-surface-3 cursor-pointer transition-colors">
                    <td className="px-4 py-3 font-bold text-white whitespace-nowrap">{t.pair}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${t.direction === 'long' ? 'bg-accent-green/20 text-accent-green' : 'bg-accent-red/20 text-accent-red'}`}>
                        {t.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-muted whitespace-nowrap">{t.account_name}</td>
                    <td className="px-4 py-3 text-right text-muted whitespace-nowrap">{t.setup_type || '—'}</td>
                    <td className="px-4 py-3 text-right text-muted whitespace-nowrap">{t.session || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">{t.entry_price}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300">{t.exit_price ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-accent-blue font-semibold">{t.rr_ratio != null ? `${t.rr_ratio}R` : '—'}</td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold ${t.pnl > 0 ? 'text-accent-green' : t.pnl < 0 ? 'text-accent-red' : 'text-muted'}`}>
                      {t.pnl != null ? (t.pnl >= 0 ? `+$${t.pnl}` : `-$${Math.abs(t.pnl)}`) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.outcome ? (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase ${
                          t.outcome === 'win' ? 'bg-accent-green/20 text-accent-green' :
                          t.outcome === 'loss' ? 'bg-accent-red/20 text-accent-red' :
                          'bg-accent-yellow/20 text-accent-yellow'
                        }`}>{t.outcome}</span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.emotional_state ? (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${EMOTION_BADGE[t.emotional_state] || 'bg-surface-4 text-muted'}`}>
                          {t.emotional_state}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-muted whitespace-nowrap">{t.entry_time?.split(' ')[0] || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddTrade && (
        <AddTradeForm accounts={accounts} onSave={handleTradeSaved} onClose={() => setShowAddTrade(false)} />
      )}
      {selectedTrade && <TradeModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} />}
    </div>
  );
}
