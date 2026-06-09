import React, { useEffect, useState } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';

function formatDate(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export default function AIAnalysis() {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    const res = await axios.get('/api/ai');
    setReports(res.data);
    if (res.data.length > 0 && !selectedReport) setSelectedReport(res.data[0]);
    setLoading(false);
  }

  async function generateReport() {
    setGenerating(true);
    setError('');
    try {
      const res = await axios.post('/api/ai/generate');
      setReports(prev => [res.data, ...prev]);
      setSelectedReport(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate report. Check your ANTHROPIC_API_KEY in .env');
    } finally {
      setGenerating(false);
    }
  }

  async function deleteReport(id, e) {
    e.stopPropagation();
    await axios.delete(`/api/ai/${id}`);
    const next = reports.filter(r => r.id !== id);
    setReports(next);
    if (selectedReport?.id === id) setSelectedReport(next[0] || null);
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-muted text-sm animate-pulse">Loading reports...</div>
    </div>
  );

  return (
    <div className="p-6 space-y-5 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">AI Analysis</h1>
          <p className="text-xs text-muted mt-0.5">Claude-powered trading coach reports</p>
        </div>
        <button onClick={generateReport} disabled={generating}
          className="flex items-center gap-2 px-5 py-2.5 bg-accent-blue text-white text-sm font-semibold rounded-lg hover:bg-accent-blue/90 transition-colors disabled:opacity-50">
          {generating ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Generating...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Generate Analysis Report
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-accent-red/10 border border-accent-red/30 rounded-xl px-4 py-3 text-sm text-accent-red">
          {error}
        </div>
      )}

      {generating && (
        <div className="bg-accent-blue/10 border border-accent-blue/30 rounded-xl px-4 py-3 text-sm text-accent-blue flex items-center gap-2">
          <svg className="w-4 h-4 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Sending trade data to Claude... This may take 15–30 seconds.
        </div>
      )}

      <div className="flex gap-5 min-h-0" style={{ height: 'calc(100vh - 200px)' }}>
        {/* Report list sidebar */}
        <div className="w-64 flex-shrink-0 space-y-2 overflow-y-auto">
          <p className="text-xs text-muted uppercase tracking-widest px-1 mb-3">Report History</p>
          {reports.length === 0 ? (
            <div className="text-muted text-xs px-1">
              <p>No reports yet.</p>
              <p className="mt-1">Generate your first analysis above.</p>
            </div>
          ) : (
            reports.map(r => (
              <div key={r.id} onClick={() => setSelectedReport(r)}
                className={`group bg-surface-2 border rounded-xl p-4 cursor-pointer transition-colors ${
                  selectedReport?.id === r.id
                    ? 'border-accent-blue bg-accent-blue/5'
                    : 'border-border hover:border-accent-blue/40'
                }`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">Full Analysis</p>
                    <p className="text-xs text-muted mt-0.5">{formatDate(r.generated_at)}</p>
                    <p className="text-xs text-muted mt-1">{r.trades_analysed_count} trades</p>
                  </div>
                  <button onClick={e => deleteReport(r.id, e)}
                    className="text-muted hover:text-accent-red opacity-0 group-hover:opacity-100 transition-all flex-shrink-0 mt-0.5">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Report content */}
        <div className="flex-1 bg-surface-2 border border-border rounded-xl overflow-y-auto">
          {!selectedReport ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
              <div className="w-14 h-14 rounded-full bg-surface-3 flex items-center justify-center">
                <svg className="w-7 h-7 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-semibold">No report selected</p>
                <p className="text-muted text-sm mt-1">Generate your first analysis report to get Claude's coaching insights on your trade data.</p>
              </div>
            </div>
          ) : (
            <div className="p-7">
              <div className="flex items-center justify-between mb-6 pb-5 border-b border-border">
                <div>
                  <h2 className="font-bold text-white text-base">Full Trade Analysis</h2>
                  <p className="text-xs text-muted mt-0.5">{formatDate(selectedReport.generated_at)} · {selectedReport.trades_analysed_count} trades analysed</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-green animate-pulse" />
                  <span className="text-xs text-accent-green">Claude</span>
                </div>
              </div>
              <div className="markdown-report">
                <ReactMarkdown>{selectedReport.content}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
