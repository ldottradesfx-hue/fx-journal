import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, Link } from 'react-router-dom';
import MetricCard from '../components/MetricCard';
import AddAccountForm from '../components/AddAccountForm';
import TradeModal from '../components/TradeModal';
import AddTradeForm from '../components/AddTradeForm';

const TYPE_BADGE = {
  live: 'bg-accent-green/20 text-accent-green',
  demo: 'bg-accent-blue/20 text-accent-blue',
  funded: 'bg-accent-purple/20 text-accent-purple',
};

export default function Accounts() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [accountTrades, setAccountTrades] = useState([]);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    if (id && accounts.length) {
      const acc = accounts.find(a => String(a.id) === String(id));
      if (acc) {
        setSelectedAccount(acc);
        loadAccountTrades(id);
      }
    } else {
      setSelectedAccount(null);
      setAccountTrades([]);
    }
  }, [id, accounts]);

  async function loadAccounts() {
    const res = await axios.get('/api/accounts');
    setAccounts(res.data);
    setLoading(false);
  }

  async function loadAccountTrades(accountId) {
    const res = await axios.get('/api/trades', { params: { account_id: accountId } });
    setAccountTrades(res.data);
  }

  function handleAccountSaved(acc) {
    setShowAddAccount(false);
    loadAccounts();
  }

  function handleTradeSaved() {
    setShowAddTrade(false);
    if (id) loadAccountTrades(id);
    loadAccounts();
  }

  if (loading) return <div className="flex items-center justify-center h-full"><p className="text-muted text-sm animate-pulse">Loading...</p></div>;

  // Account detail view
  if (selectedAccount) {
    const acc = selectedAccount;
    const pnlColor = acc.total_pnl >= 0 ? 'green' : 'red';
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/accounts')} className="text-muted hover:text-white text-sm transition-colors">← Accounts</button>
          <span className="text-border">/</span>
          <h1 className="text-lg font-bold text-white">{acc.name}</h1>
          <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${TYPE_BADGE[acc.account_type]}`}>
            {acc.account_type.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Current Balance" value={`$${(acc.current_balance || 0).toLocaleString()}`}
            sub={`Started $${(acc.starting_balance || 0).toLocaleString()}`} color="blue" />
          <MetricCard label="Total P&L" value={`${acc.total_pnl >= 0 ? '+' : ''}$${acc.total_pnl}`} color={pnlColor} />
          <MetricCard label="Win Rate" value={`${acc.win_rate}%`} color={acc.win_rate >= 50 ? 'green' : 'red'} />
          <MetricCard label="Trades" value={acc.trade_count} sub={`Avg R:R ${acc.avg_rr}R`} />
        </div>

        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-white">Trades — {acc.name}</p>
            <button onClick={() => setShowAddTrade(true)}
              className="px-4 py-2 bg-accent-green text-surface-0 text-xs font-semibold rounded-lg hover:bg-accent-green/90 transition-colors">
              + Log Trade
            </button>
          </div>
          <TradesTable trades={accountTrades} onRowClick={setSelectedTrade} />
        </div>

        {showAddTrade && (
          <AddTradeForm accounts={accounts} onSave={handleTradeSaved}
            onClose={() => setShowAddTrade(false)} initialAccountId={acc.id} />
        )}
        {selectedTrade && <TradeModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} />}
      </div>
    );
  }

  // Accounts list view
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Accounts</h1>
          <p className="text-xs text-muted mt-0.5">{accounts.length} account{accounts.length !== 1 ? 's' : ''} configured</p>
        </div>
        <button onClick={() => setShowAddAccount(true)}
          className="px-4 py-2 bg-accent-green text-surface-0 text-sm font-semibold rounded-lg hover:bg-accent-green/90 transition-colors">
          + Add Account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-16 text-muted text-sm">No accounts yet. Add your first account above.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map(acc => {
            const pnlPos = (acc.total_pnl || 0) >= 0;
            return (
              <Link key={acc.id} to={`/accounts/${acc.id}`}
                className="bg-surface-2 border border-border rounded-xl p-5 hover:border-accent-blue/50 transition-colors group cursor-pointer block">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="font-bold text-white group-hover:text-accent-green transition-colors">{acc.name}</p>
                    <p className="text-xs text-muted mt-0.5">{acc.broker || 'No broker'}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${TYPE_BADGE[acc.account_type]}`}>
                    {acc.account_type.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted">Balance</p>
                    <p className="text-sm font-bold text-white">${(acc.current_balance || 0).toLocaleString()} <span className="text-muted font-normal">{acc.currency}</span></p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">P&L</p>
                    <p className={`text-sm font-bold ${pnlPos ? 'text-accent-green' : 'text-accent-red'}`}>
                      {pnlPos ? '+' : ''}${acc.total_pnl}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Win Rate</p>
                    <p className={`text-sm font-bold ${acc.win_rate >= 50 ? 'text-accent-green' : 'text-accent-red'}`}>{acc.win_rate}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Trades</p>
                    <p className="text-sm font-bold text-white">{acc.trade_count}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted">Avg R:R</span>
                  <span className="text-xs font-semibold text-accent-blue">{acc.avg_rr}R</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showAddAccount && <AddAccountForm onSave={handleAccountSaved} onClose={() => setShowAddAccount(false)} />}
    </div>
  );
}

function TradesTable({ trades, onRowClick }) {
  if (trades.length === 0) return <p className="text-muted text-sm">No trades for this account.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-muted border-b border-border">
            {['Pair','Dir','Setup','Session','Entry','Exit','R:R','P&L','Outcome','Emotion','Date'].map(h => (
              <th key={h} className={`pb-2 font-normal ${h === 'Pair' ? 'text-left' : 'text-right'}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {trades.map(t => (
            <tr key={t.id} onClick={() => onRowClick(t)}
              className="hover:bg-surface-3 cursor-pointer transition-colors">
              <td className="py-2.5 font-semibold text-white">{t.pair}</td>
              <td className="py-2.5 text-right">
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${t.direction === 'long' ? 'bg-accent-green/20 text-accent-green' : 'bg-accent-red/20 text-accent-red'}`}>
                  {t.direction.toUpperCase()}
                </span>
              </td>
              <td className="py-2.5 text-right text-muted">{t.setup_type || '—'}</td>
              <td className="py-2.5 text-right text-muted">{t.session || '—'}</td>
              <td className="py-2.5 text-right text-slate-300 font-mono">{t.entry_price}</td>
              <td className="py-2.5 text-right text-slate-300 font-mono">{t.exit_price ?? '—'}</td>
              <td className="py-2.5 text-right text-accent-blue">{t.rr_ratio != null ? `${t.rr_ratio}R` : '—'}</td>
              <td className={`py-2.5 text-right font-mono ${t.pnl > 0 ? 'text-accent-green' : t.pnl < 0 ? 'text-accent-red' : 'text-muted'}`}>
                {t.pnl != null ? (t.pnl >= 0 ? `+$${t.pnl}` : `-$${Math.abs(t.pnl)}`) : '—'}
              </td>
              <td className={`py-2.5 text-right uppercase font-semibold text-[10px] ${t.outcome === 'win' ? 'text-accent-green' : t.outcome === 'loss' ? 'text-accent-red' : 'text-accent-yellow'}`}>
                {t.outcome || '—'}
              </td>
              <td className="py-2.5 text-right text-muted">{t.emotional_state || '—'}</td>
              <td className="py-2.5 text-right text-muted">{t.entry_time?.split(' ')[0] || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
