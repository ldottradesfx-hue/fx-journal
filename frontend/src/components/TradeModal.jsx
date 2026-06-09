import React from 'react';

const OUTCOME_COLOR = { win: 'text-accent-green', loss: 'text-accent-red', breakeven: 'text-accent-yellow' };
const EMOTION_COLOR = {
  Calm: 'bg-accent-green/20 text-accent-green',
  Confident: 'bg-accent-blue/20 text-accent-blue',
  Anxious: 'bg-accent-yellow/20 text-accent-yellow',
  Revenge: 'bg-accent-red/20 text-accent-red',
  Bored: 'bg-surface-4 text-muted',
  FOMO: 'bg-accent-purple/20 text-accent-purple',
};

function Field({ label, value, className = '' }) {
  if (value == null || value === '') return null;
  return (
    <div>
      <p className="text-xs text-muted uppercase tracking-widest mb-0.5">{label}</p>
      <p className={`text-sm ${className}`}>{value}</p>
    </div>
  );
}

export default function TradeModal({ trade, onClose }) {
  if (!trade) return null;

  const pnlColor = trade.pnl > 0 ? 'text-accent-green' : trade.pnl < 0 ? 'text-accent-red' : 'text-muted';

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-2 border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="font-bold text-white text-lg">{trade.pair}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${trade.direction === 'long' ? 'bg-accent-green/20 text-accent-green' : 'bg-accent-red/20 text-accent-red'}`}>
              {trade.direction.toUpperCase()}
            </span>
            {trade.outcome && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono uppercase ${
                trade.outcome === 'win' ? 'bg-accent-green/20 text-accent-green' :
                trade.outcome === 'loss' ? 'bg-accent-red/20 text-accent-red' :
                'bg-accent-yellow/20 text-accent-yellow'
              }`}>
                {trade.outcome}
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-muted hover:text-white transition-colors text-xl leading-none">×</button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label="Account" value={trade.account_name} />
            <Field label="Session" value={trade.session} />
            <Field label="Setup" value={trade.setup_type} />
            <Field label="Entry" value={trade.entry_price} />
            <Field label="Exit" value={trade.exit_price ?? '—'} />
            <Field label="Stop Loss" value={trade.stop_loss ?? '—'} />
            <Field label="Take Profit" value={trade.take_profit ?? '—'} />
            <Field label="Lot Size" value={trade.lot_size} />
            <Field label="R:R Ratio" value={trade.rr_ratio != null ? `${trade.rr_ratio}R` : '—'} />
            <Field label="P&L" value={trade.pnl != null ? `${trade.pnl >= 0 ? '+' : ''}$${trade.pnl}` : '—'} className={pnlColor} />
            <Field label="Entry Time" value={trade.entry_time} />
            <Field label="Exit Time" value={trade.exit_time ?? '—'} />
          </div>

          {trade.emotional_state && (
            <div>
              <p className="text-xs text-muted uppercase tracking-widest mb-1.5">Emotional State</p>
              <span className={`text-xs px-3 py-1 rounded-full font-mono ${EMOTION_COLOR[trade.emotional_state] || 'bg-surface-4 text-muted'}`}>
                {trade.emotional_state}
              </span>
            </div>
          )}

          {trade.journal_notes && (
            <div>
              <p className="text-xs text-muted uppercase tracking-widest mb-2">Journal Notes</p>
              <div className="bg-surface-3 border border-border rounded-lg p-4 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                {trade.journal_notes}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
