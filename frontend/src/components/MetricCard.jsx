import React from 'react';

export default function MetricCard({ label, value, sub, color = 'default', large = false }) {
  const colorMap = {
    green: 'text-accent-green',
    red: 'text-accent-red',
    blue: 'text-accent-blue',
    yellow: 'text-accent-yellow',
    purple: 'text-accent-purple',
    default: 'text-white',
  };

  return (
    <div className="bg-surface-2 border border-border rounded-xl p-5">
      <p className="text-xs text-muted uppercase tracking-widest mb-1">{label}</p>
      <p className={`font-bold ${large ? 'text-3xl' : 'text-2xl'} ${colorMap[color] || colorMap.default}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </div>
  );
}
