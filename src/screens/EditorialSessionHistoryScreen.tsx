import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Filter, ArrowRight, CheckCircle2, Clock, XCircle, ShieldAlert } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { formatDate } from '../lib/utils';
import { SessionStatus } from '../types/database';
import { SecondaryButton } from '../components/ui/SecondaryButton';

export const EditorialSessionHistoryScreen: React.FC = () => {
  const { sessions, auditLogs } = useGroup();
  const [statusFilter, setStatusFilter] = useState<'all' | SessionStatus>('all');
  const [showAuditLogs, setShowAuditLogs] = useState(false);

  const filteredSessions = sessions.filter(s => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
            HISTORICAL LOG ARCHIVE
          </p>
          <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
            SESSION HISTORY
          </h1>
          <p className="font-mono text-xs uppercase tracking-wider text-deep-black/80 mt-1">
            Chronological registry of all approved, pending, and rejected game nights.
          </p>
        </div>

        <SecondaryButton
          onClick={() => setShowAuditLogs(!showAuditLogs)}
          className="bg-deep-black text-white hover:bg-neutral-900 shrink-0 flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-primary" />
          <span>{showAuditLogs ? 'HIDE AUDIT LOG' : 'VIEW AUDIT TRAIL'}</span>
        </SecondaryButton>
      </div>

      {/* Audit Trail Drawer if open */}
      {showAuditLogs && (
        <div className="border-4 border-deep-black bg-deep-black text-white p-5 shadow-brutal-lg space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-white/20">
            <span className="font-display font-black uppercase text-primary tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-primary" /> IMMUTABLE AUDIT LOGS
            </span>
            <span className="text-white/60">{auditLogs.length} EVENTS</span>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-2">
            {auditLogs.length === 0 ? (
              <p className="text-white/50 py-2">NO AUDIT RECORDS FOUND.</p>
            ) : (
              auditLogs.map(log => (
                <div key={log.id} className="p-2 border border-white/20 bg-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-primary font-bold">{log.profile?.display_name || 'USER'}</span>
                    <span className="text-white/70 mx-1.5">•</span>
                    <span className="bg-primary/20 text-primary px-1.5 py-0.5">{log.action}</span>
                    {log.details && (
                      <span className="text-white/50 block text-[10px] mt-0.5">
                        {JSON.stringify(log.details)}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-white/50 shrink-0 ml-2">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex border-4 border-deep-black bg-warm-cream shadow-brutal-sm p-1 gap-1 font-display font-black text-xs uppercase">
        {(['all', 'approved', 'pending', 'rejected'] as const).map(st => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`flex-1 py-2.5 tracking-wider transition-all border-2 ${
              statusFilter === st
                ? 'bg-deep-black text-primary border-deep-black shadow-sm'
                : 'border-transparent text-deep-black hover:bg-black/5'
            }`}
          >
            {st} ({sessions.filter(s => st === 'all' || s.status === st).length})
          </button>
        ))}
      </div>

      {/* Session List */}
      <div className="space-y-3">
        {filteredSessions.length === 0 ? (
          <div className="border-4 border-deep-black bg-warm-cream p-12 text-center shadow-brutal">
            <p className="font-mono text-xs uppercase tracking-wider text-deep-black/60">
              No sessions match the selected filter.
            </p>
          </div>
        ) : (
          filteredSessions.map(session => {
            const results = session.results || [];
            return (
              <Link
                key={session.id}
                to={`/session/${session.id}`}
                className="border-4 border-deep-black bg-warm-cream p-5 shadow-brutal hover:bg-white transition-all block group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b-2 border-deep-black">
                  <div className="flex items-center gap-3">
                    <span className="font-display font-black text-xl uppercase text-deep-black group-hover:underline">
                      {formatDate(session.session_date)}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-black uppercase px-2.5 py-0.5 border border-deep-black shadow-brutal-sm ${
                        session.status === 'approved'
                          ? 'bg-status-approved text-white'
                          : session.status === 'pending'
                          ? 'bg-primary text-deep-black'
                          : 'bg-status-rejected text-white'
                      }`}
                    >
                      {session.status}
                    </span>
                  </div>

                  <span className="font-mono text-xs text-deep-black/70 uppercase">
                    RECORDED BY {session.creator?.display_name || 'MEMBER'} • {session.total_matches} TOTAL MATCHES
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {results.map(r => (
                      <span
                        key={r.user_id}
                        className="font-mono text-xs bg-deep-black text-white px-2 py-1 border border-deep-black font-medium"
                      >
                        {r.profile?.display_name}: <strong>{r.wins}w</strong>
                      </span>
                    ))}
                  </div>

                  <span className="font-display font-black text-xs uppercase flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    SESSION DETAILS <ArrowRight className="w-3.5 h-3.5" />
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
