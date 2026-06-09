import React, { useState } from 'react';
import axios from 'axios';

const DEFAULT = { name: '', broker: '', account_type: 'live', starting_balance: '', currency: 'USD' };

export default function AddAccountForm({ onSave, onClose }) {
  const [form, setForm] = useState(DEFAULT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await axios.post('/api/accounts', form);
      onSave(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save account');
    } finally {
      setSaving(false);
    }
  }

  const inputCls = 'w-full bg-surface-3 border border-border rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-accent-blue transition-colors';
  const labelCls = 'text-xs text-muted uppercase tracking-widest mb-1 block';

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-2 border border-border rounded-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-bold text-white">Add Account</h2>
          <button onClick={onClose} className="text-muted hover:text-white text-xl leading-none">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className={labelCls}>Account Name *</label>
            <input className={inputCls} placeholder="e.g. Primary Live" value={form.name}
              onChange={e => set('name', e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Broker</label>
              <input className={inputCls} placeholder="e.g. FTMO" value={form.broker}
                onChange={e => set('broker', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Account Type</label>
              <select className={inputCls} value={form.account_type} onChange={e => set('account_type', e.target.value)}>
                <option value="live">Live</option>
                <option value="demo">Demo</option>
                <option value="funded">Funded</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Starting Balance *</label>
              <input className={inputCls} type="number" step="any" placeholder="10000"
                value={form.starting_balance} onChange={e => set('starting_balance', e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Currency</label>
              <input className={inputCls} placeholder="USD" value={form.currency}
                onChange={e => set('currency', e.target.value.toUpperCase())} />
            </div>
          </div>
          {error && <p className="text-accent-red text-sm">{error}</p>}
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose}
              className="px-5 py-2 text-sm text-muted hover:text-white border border-border rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 text-sm bg-accent-green text-surface-0 font-semibold rounded-lg hover:bg-accent-green/90 transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
