import { Download, History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuditCategory, AuditSeverity, SystemAuditLogEntry } from '../types/srms';

interface SystemAuditLogPanelProps {
  auditLogs: SystemAuditLogEntry[];
}

const CATEGORIES: ReadonlyArray<'All' | AuditCategory> = [
  'All',
  'Registration',
  'Results',
  'Accounts',
  'Payments',
  'Curriculum',
  'System',
];

const SEVERITIES: ReadonlyArray<'All' | AuditSeverity> = ['All', 'info', 'warning', 'critical'];

function csvEscape(value: string): string {
  const safe = String(value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}

export function SystemAuditLogPanel({ auditLogs }: SystemAuditLogPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AuditCategory>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | AuditSeverity>('All');

  const stats = useMemo(() => {
    const registrations = auditLogs.filter((l) => l.category === 'Registration').length;
    const resultUploads = auditLogs.filter((l) => l.category === 'Results').length;
    const deletions = auditLogs.filter((l) => l.severity === 'critical').length;
    return {
      total: auditLogs.length,
      registrations,
      resultUploads,
      deletions,
    };
  }, [auditLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      const matchesCat = categoryFilter === 'All' || entry.category === categoryFilter;
      const matchesSev = severityFilter === 'All' || entry.severity === severityFilter;
      const matchesSearch =
        !q ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorIdentifier.toLowerCase().includes(q) ||
        entry.actionType.toLowerCase().includes(q) ||
        entry.targetLabel.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q);
      return matchesCat && matchesSev && matchesSearch;
    });
  }, [auditLogs, searchQuery, categoryFilter, severityFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'Category',
      'Action Type',
      'Severity',
      'Actor Role',
      'Actor Name',
      'Actor Identifier',
      'Target',
      'Details',
    ];
    const rows = filteredLogs.map((l) =>
      [
        csvEscape(l.timestamp),
        csvEscape(l.category),
        csvEscape(l.actionType),
        csvEscape(l.severity.toUpperCase()),
        csvEscape(l.actorRole),
        csvEscape(l.actorName),
        csvEscape(l.actorIdentifier),
        csvEscape(l.targetLabel),
        csvEscape(l.details),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jsumahsm_srms_audit_log_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Total Audit Events</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Student Registrations</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
            {stats.registrations}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Result Uploads & Edits</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
            {stats.resultUploads}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Critical / Deletion Events</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-red-700 tabular-nums">
            {stats.deletions}
          </div>
        </div>
      </div>

      {/* Audit Trail Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-900" />
              <h2 className="font-sans text-base font-semibold text-slate-900">
                System Audit Log ({filteredLogs.length})
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Chronological institutional trail of student registrations, result uploads, account deletions, payment approvals, and system configuration updates.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Audit CSV</span>
          </button>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actor, matric, action, details..."
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter audit category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | AuditCategory)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter audit severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'All' | AuditSeverity)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
            >
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  Severity: {s === 'All' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          {filteredLogs.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
              No audit log entries match the selected filters.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Timestamp</th>
                  <th className="py-2.5 pr-3 font-medium">Actor</th>
                  <th className="py-2.5 pr-3 font-medium">Category & Action</th>
                  <th className="py-2.5 pr-3 font-medium">Target</th>
                  <th className="py-2.5 pr-3 font-medium">Details</th>
                  <th className="py-2.5 text-right font-medium">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const sevText =
                    log.severity === 'critical'
                      ? 'text-red-700'
                      : log.severity === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                  return (
                    <tr key={log.id} className="align-top hover:bg-slate-50">
                      <td className="py-3 pr-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">
                          {log.actorName}{' '}
                          <span className="font-normal text-slate-500">({log.actorRole})</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {log.actorIdentifier}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{log.category}</div>
                        <div className="font-mono text-[11px] text-blue-700">
                          {log.actionType}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-medium text-slate-800">
                        {log.targetLabel}
                      </td>
                      <td className="py-3 pr-3 max-w-md leading-relaxed text-slate-600">
                        {log.details}
                      </td>
                      <td className={`py-3 text-right font-mono font-semibold uppercase whitespace-nowrap ${sevText}`}>
                        {log.severity}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
