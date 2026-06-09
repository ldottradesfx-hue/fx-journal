import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts';
import MetricCard from '../components/MetricCard';
import { Link } from 'react-router-dom';

const SESSION_COLORS = {
  London: '#3b82f6',
  'New York': '#00d4aa',
  Asian: '#a855f7',
  Other: '#6b7a99',
};

function fmt(v) { return v >= 0 ? `+$${v.toLocaleString()}` : `-$${Math.abs(v).toLocaleString()}`; }

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const v = payload[0].value;
  return (
    <div className="bg-surface-3 border border-border rounded-lg px-3 py-2 text-xs">
      <p className="text-muted mb-1">{label}</p>
      <p className={`font-bold ${v >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>{fmt(v)}</p>
    </div>
  );
};

const SetupTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-3 border border-border rounded-lg px-3 py-2 text-xs">
      <p className="text-white font-bold mb-1">{payload[0]?.payload?.setup_type}</p>
      <p className="text-accent-green">Win rate: {payload[0]?.payload?.win_rate}%</p>
      <p className="text-muted">Trades: {payload[0]?.payload?.total}</p>
      <p className="text-accent-blue">Avg R:R: {payload[0]?.payload?.avg_rr}R</p>
    </div>
  );
};

const OUTCOME_STYLE = {
  win: 'text-accent-green',
  loss: 'text-accent-red',
  breakeven: 'text-accent-yellow',
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accountFilter, setAccountFilter] = useState('all');
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    Promise.all([axios.get('/api/stats'), axios.get('/api/accounts')]).then(([s, a]) => {
      setStats(s.data);
      setAccounts(a.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-muted text-sm animate-pulse">Loading dashboard...</div>
    </div>
  );

  const pnlData = accountFilter === 'all'
    ? stats.pnl_timeline
    : (() => {
        const filtered = stats.pnl_timeline.filter(t => String(t.account_id) === String(accountFilter));
        let cum = 0;
        return filtered.map(t => ({ ...t, cumulative_pnl: (cum += t.pnl) }));
      })();

  const pnlColor = (stats.total_pnl || 0) >= 0 ? 'green' : 'red';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Dashboard</h1>
          <p className="text-xs text-muted mt-0.5">Overview across all accounts</p>
        </div>
        <Link to="/journal"
          className="flex items-center gap-2 px-4 py-2 bg-accent-green text-surface-0 text-sm font-semibold rounded-lg hover:bg-accent-green/90 transition-colors">
          + Log Trade
        </Link>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard label="Accounts" value={stats.total_accounts} />
        <MetricCard label="Combined Balance"
          value={`$${(stats.combined_balance || 0).toLocaleString()}`} color="blue" />
        <MetricCard label="Win Rate"
          value={`${stats.overall_win_rate}%`}
          color={stats.overall_win_rate >= 50 ? 'green' : 'red'} />
        <MetricCard label="Total P&L"
          value={fmt(stats.total_pnl || 0)}
          color={pnlColor} />
        <MetricCard label="Avg R:R"
          value={`${stats.avg_rr}R`}
          color={stats.avg_rr >= 1 ? 'green' : 'yellow'} />
        <MetricCard label="Total Trades" value={stats.total_trades} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* PnL chart */}
        <div className="lg:col-span-2 bg-surface-2 border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-white">Cumulative P&L</p>
            <select
              className="bg-surface-3 border border-border text-xs text-slate-300 rounded-lg px-3 py-1.5 focus:outline-none"
              value={accountFilter} onChange={e => setAccountFilter(e.target.value)}>
              <option value="all">All Accounts</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          {pnlData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-muted text-sm">No trade data</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={pnlData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3347" />
                <XAxis dataKey="date" tick={{ fill: '#6b7a99', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#6b7a99', fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={v => `$${v}`} width={55} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="cumulative_pnl" stroke="#00d4aa" strokeWidth={2}
                  dot={false} activeDot={{ r: 4, fill: '#00d4aa' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Session breakdown */}
        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <p className="text-sm font-semibold text-white mb-4">Win Rate by Session</p>
          <div className="space-y-3">
            {stats.session_stats.filter(s => s.total > 0).map(s => (
              <div key={s.session}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-300">{s.session}</span>
                  <span className="text-muted">{s.wins}W / {s.losses}L</span>
                  <span className="font-semibold" style={{ color: SESSION_COLORS[s.session] }}>
                    {s.win_rate}%
                  </span>
                </div>
                <div className="w-full bg-surface-4 rounded-full h-1.5">
                  <div className="h-1.5 rounded-full transition-all"
                    style={{ width: `${s.win_rate}%`, backgroundColor: SESSION_COLORS[s.session] }} />
                </div>
              </div>
            ))}
            {stats.session_stats.every(s => s.total === 0) && (
              <p className="text-muted text-sm">No session data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Setup performance chart */}
      {stats.setup_stats.length > 0 && (
        <div className="bg-surface-2 border border-border rounded-xl p-5">
          <p className="text-sm font-semibold text-white mb-4">Win Rate by Setup</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={stats.setup_stats} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3347" vertical={false} />
              <XAxis dataKey="setup_type" tick={{ fill: '#6b7a99', fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#6b7a99', fontSize: 10 }} tickLine={false} axisLine={false}
                tickFormatter={v => `${v}%`} domain={[0, 100]} width={38} />
              <Tooltip content={<SetupTooltip />} />
              <Bar dataKey="win_rate" radius={[4, 4, 0, 0]}>
                {stats.setup_stats.map((entry, i) => (
                  <Cell key={i} fill={entry.win_rate >= 50 ? '#00d4aa' : '#ff4d6a'} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent trades */}
      <div className="bg-surface-2 border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-white">Recent Trades</p>
          <Link to="/journal" className="text-xs text-accent-blue hover:underline">View all →</Link>
        </div>
        {stats.recent_trades.length === 0 ? (
          <p className="text-muted text-sm">No trades logged yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted border-b border-border">
                  <th className="text-left pb-2 font-normal">Pair</th>
                  <th className="text-left pb-2 font-normal">Dir</th>
                  <th className="text-left pb-2 font-normal">Setup</th>
                  <th className="text-left pb-2 font-normal">Session</th>
                  <th className="text-right pb-2 font-normal">R:R</th>
                  <th className="text-right pb-2 font-normal">P&L</th>
                  <th className="text-right pb-2 font-normal">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.recent_trades.map(t => (
                  <tr key={t.id} className="hover:bg-surface-3 transition-colors">
                    <td className="py-2.5 font-semibold text-white">{t.pair}</td>
                    <td className="py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${t.direction === 'long' ? 'bg-accent-green/20 text-accent-green' : 'bg-accent-red/20 text-accent-red'}`}>
                        {t.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 text-muted">{t.setup_type || '—'}</td>
                    <td className="py-2.5 text-muted">{t.session || '—'}</td>
                    <td className="py-2.5 text-right text-accent-blue">{t.rr_ratio != null ? `${t.rr_ratio}R` : '—'}</td>
                    <td className={`py-2.5 text-right font-mono ${t.pnl > 0 ? 'text-accent-green' : t.pnl < 0 ? 'text-accent-red' : 'text-muted'}`}>
                      {t.pnl != null ? (t.pnl >= 0 ? `+$${t.pnl}` : `-$${Math.abs(t.pnl)}`) : '—'}
                    </td>
                    <td className={`py-2.5 text-right uppercase font-semibold ${OUTCOME_STYLE[t.outcome] || 'text-muted'}`}>
                      {t.outcome || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
