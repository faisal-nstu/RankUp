import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  History, 
  Filter, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { formatDate } from '../lib/utils';
import { SessionStatus } from '../types/database';

export const SessionHistoryScreen: React.FC = () => {
  const { sessions, auditLogs } = useGroup();
  const [statusFilter, setStatusFilter] = useState<'all' | SessionStatus>('all');
  const [searchDate, setSearchDate] = useState('');
  const [showAuditLogs, setShowAuditLogs] = useState(false);

  const filteredSessions = sessions.filter(s => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (searchDate && !s.session_date.includes(searchDate)) return false;
    return true;
  });

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <History className="w-6 h-6 text-primary" />
            Session History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse all game night submissions, peer approvals, and audit records.
          </p>
        </div>

        <button
          onClick={() => setShowAuditLogs(!showAuditLogs)}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 self-start sm:self-auto ${
            showAuditLogs
              ? 'bg-primary/20 text-purple-300 border-primary/40'
              : 'bg-surface-100 text-slate-400 border-card-border hover:text-white'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>{showAuditLogs ? 'Hide Audit Log' : 'View Audit Log'}</span>
        </button>
      </div>

      {/* Audit Log Drawer / Card if toggled */}
      {showAuditLogs && (
        <div className="bg-card border border-primary/30 p-5 rounded-2xl space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between pb-2 border-b border-card-border">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-primary" /> Immutable Audit Log
            </span>
            <span className="text-[11px] text-slate-400">{auditLogs.length} events logged</span>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-2 pr-2 text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-slate-500 py-2">No audit events recorded yet.</p>
            ) : (
              auditLogs.map(log => (
                <div key={log.id} className="p-2.5 rounded-lg bg-surface-100/70 border border-card-border flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-white">{log.profile?.display_name || 'Member'}</span>
                    <span className="text-slate-400 mx-1.5">performed</span>
                    <span className="font-mono text-purple-300 bg-surface-200 px-1 py-0.5 rounded text-[11px]">
                      {log.action}
                    </span>
                    {log.details && (
                      <span className="text-slate-400 text-[11px] block mt-0.5">
                        {JSON.stringify(log.details)}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap ml-2">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-card border border-card-border p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto text-xs font-semibold">
          <span className="text-slate-500 mr-2 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Status:
          </span>
          {(['all', 'approved', 'pending', 'rejected'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                statusFilter === st
                  ? 'bg-primary text-white font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200 bg-surface-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filter date (YYYY-MM)..."
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            className="w-full sm:w-48 bg-surface-100 border border-card-border rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Sessions List */}
      <div className="space-y-3">
        {filteredSessions.length === 0 ? (
          <div className="bg-card border border-card-border p-12 rounded-2xl text-center">
            <p className="text-slate-400 text-sm">No sessions match your filter criteria.</p>
          </div>
        ) : (
          filteredSessions.map(session => {
            const results = session.results || [];
            return (
              <Link
                key={session.id}
                to={`/session/${session.id}`}
                className="bg-card border border-card-border hover:border-primary/40 rounded-2xl p-5 shadow-lg block transition-all group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-white group-hover:text-purple-300 transition">
                      {formatDate(session.session_date)}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        session.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : session.status === 'pending'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {session.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                      {session.status === 'pending' && <Clock className="w-3 h-3" />}
                      {session.status === 'rejected' && <XCircle className="w-3 h-3" />}
                      {session.status}
                    </span>
                  </div>

                  <span className="text-xs text-slate-400">
                    Recorded by {session.creator?.display_name || 'Member'} • {session.total_matches} matches
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-card-border/60">
                  <div className="flex flex-wrap gap-1.5">
                    {results.map(r => (
                      <span key={r.user_id} className="text-xs bg-surface-100 px-2 py-1 rounded text-slate-300 font-medium">
                        {r.profile?.display_name || 'Player'}: <strong className="text-white">{r.wins} wins</strong>
                      </span>
                    ))}
                  </div>

                  <span className="text-xs text-primary font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Session details <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};
