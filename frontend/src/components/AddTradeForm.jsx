import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SESSIONS = ['Asian', 'London', 'New York', 'Other'];
const EMOTIONS = ['Calm', 'Confident', 'Anxious', 'Revenge', 'Bored', 'FOMO'];
const OUTCOMES = ['win', 'loss', 'breakeven'];

function calcRR(direction, entry, stop, tp) {
  const e = parseFloat(entry), s = parseFloat(stop), t = parseFloat(tp);
  if (!e || !s || !t) return '';
  if (direction === 'long') {
    const risk = e - s; const reward = t - e;
    if (risk <= 0) return '';
    return (Math.round((reward / risk) * 100) / 100).toString();
  } else {
    const risk = s - e; const reward = e - t;
    if (risk <= 0) return '';
    return (Math.round((reward / risk) * 100) / 100).toString();
  }
}

function suggestSession(entryTime) {
  if (!entryTime) return '';
  const d = new Date(entryTime);
  const h = d.getUTCHours();
  if (h >= 13 && h < 16) return 'New York';
  if (h >= 7 && h < 8) return 'London';
  if (h >= 0 && h < 7) return 'Asian';
  if (h >= 8 && h < 13) return 'London';
  if (h >= 16 && h < 22) return 'New York';
  return 'Other';
}

const DEFAULT = {
  account_id: '', pair: '', direction: 'long', setup_type: '',
  entry_price: '', exit_price: '', stop_loss: '', take_profit: '',
  lot_size: '0.01', outcome: '', pnl: '', rr_ratio: '', session: '',
  entry_time: '', exit_time: '', journal_notes: '', emotional_state: '',
};

export default function AddTradeForm({ accounts, onSave, onClose, initialAccountId }) {
  const [form, setForm] = useState({ ...DEFAULT, account_id: initialAccountId || (accounts[0]?.id || '') });
  const [setupTypes, setSetupTypes] = useState([]);
  const [showSetupSuggestions, setShowSetupSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get('/api/trades/setup-types').then(r => setSetupTypes(r.data)).catch(() => {});
  }, []);

  const set = (key, val) => setForm(f => {
    const next = { ...f, [key]: val };
    // Auto-calc RR
    if (['direction', 'entry_price', 'stop_loss', 'take_profit'].includes(key)) {
      next.rr_ratio = calcRR(next.direction, next.entry_price, next.stop_loss, next.take_profit);
    }
    // Auto-suggest session
    if (key === 'entry_time') {
      next.session = suggestSession(val);
    }
    return next;
  });

  const filteredSetups = setupTypes.filter(s => s.toLowerCase().includes(form.setup_type.toLowerCase()) && s !== form.setup_type);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = { ...form };
      if (!payload.pnl) payload.pnl = 0;
      const res = await axios.post('/api/trades', payload);
      onSave(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save trade');
    } finally {
      setSaving(false);
    }
  }

  const inputCls = 'w-full bg-surface-3 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-accent-blue transition-colors';
  const labelCls = 'text-xs text-muted uppercase tracking-widest mb-1 block';

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-2 border border-border rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto"
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-bold text-white">Log New Trade</h2>
          <button onClick={onClose} className="text-muted hover:text-white text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Account *</label>
              <select className={inputCls} value={form.account_id} onChange={e => set('account_id', e.target.value)} required>
                <option value="">Select account</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Pair *</label>
              <input className={inputCls} placeholder="e.g. GBPUSD" value={form.pair}
                onChange={e => set('pair', e.target.value.toUpperCase())} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Direction *</label>
              <select className={inputCls} value={form.direction} onChange={e => set('direction', e.target.value)} required>
                <option value="long">Long</option>
                <option value="short">Short</option>
              </select>
            </div>
            <div className="relative">
              <label className={labelCls}>Setup Type</label>
              <input className={inputCls} placeholder="e.g. London Breakout" value={form.setup_type}
                onChange={e => { set('setup_type', e.target.value); setShowSetupSuggestions(true); }}
                onBlur={() => setTimeout(() => setShowSetupSuggestions(false), 150)}
                autoComplete="off" />
              {showSetupSuggestions && filteredSetups.length > 0 && (
                <ul className="absolute z-10 w-full bg-surface-3 border border-border rounded-lg mt-1 overflow-hidden">
                  {filteredSetups.map(s => (
                    <li key={s} className="px-3 py-2 text-sm text-slate-300 hover:bg-surface-4 cursor-pointer"
                      onMouseDown={() => { set('setup_type', s); setShowSetupSuggestions(false); }}>
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Entry Price *</label>
              <input className={inputCls} type="number" step="any" placeholder="1.27150"
                value={form.entry_price} onChange={e => set('entry_price', e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Exit Price</label>
              <input className={inputCls} type="number" step="any" placeholder="1.27650"
                value={form.exit_price} onChange={e => set('exit_price', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Stop Loss</label>
              <input className={inputCls} type="number" step="any" placeholder="1.26900"
                value={form.stop_loss} onChange={e => set('stop_loss', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Take Profit</label>
              <input className={inputCls} type="number" step="any" placeholder="1.27900"
                value={form.take_profit} onChange={e => set('take_profit', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>R:R Ratio</label>
              <input className={`${inputCls} text-accent-green`} readOnly
                value={form.rr_ratio ? `${form.rr_ratio}R` : '—'} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Lot Size</label>
              <input className={inputCls} type="number" step="any" placeholder="0.01"
                value={form.lot_size} onChange={e => set('lot_size', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>P&L ($)</label>
              <input className={inputCls} type="number" step="any" placeholder="250"
                value={form.pnl} onChange={e => set('pnl', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Outcome</label>
              <select className={inputCls} value={form.outcome} onChange={e => set('outcome', e.target.value)}>
                <option value="">—</option>
                {OUTCOMES.map(o => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Session</label>
              <select className={inputCls} value={form.session} onChange={e => set('session', e.target.value)}>
                <option value="">—</option>
                {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Emotional State</label>
              <select className={inputCls} value={form.emotional_state} onChange={e => set('emotional_state', e.target.value)}>
                <option value="">—</option>
                {EMOTIONS.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Entry Time</label>
              <input className={inputCls} type="datetime-local"
                value={form.entry_time} onChange={e => set('entry_time', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Exit Time</label>
              <input className={inputCls} type="datetime-local"
                value={form.exit_time} onChange={e => set('exit_time', e.target.value)} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Journal Notes</label>
            <textarea className={`${inputCls} min-h-[100px] resize-y`} placeholder="Describe the setup, execution, and what you learned..."
              value={form.journal_notes} onChange={e => set('journal_notes', e.target.value)} />
          </div>

          {error && <p className="text-accent-red text-sm">{error}</p>}

          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose}
              className="px-5 py-2 text-sm text-muted hover:text-white border border-border rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 text-sm bg-accent-green text-surface-0 font-semibold rounded-lg hover:bg-accent-green/90 transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : 'Log Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
