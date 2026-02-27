import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ClipboardList, Search, X, ChevronLeft, ChevronRight,
  Download, Loader2, RefreshCw, AlertCircle,
} from 'lucide-react';
import { apiGetAuditLogs } from '../services/apiService';
import type { AuditLog } from '../types';
import { toast } from 'sonner';

// ── Colour maps ──────────────────────────────────────────────────────────────

const ACTION_COLORS: Record<string, string> = {
  CREATE:        'bg-emerald-100 text-emerald-700',
  UPDATE:        'bg-blue-100    text-blue-700',
  DELETE:        'bg-red-100     text-red-700',
  LOGIN:         'bg-purple-100  text-purple-700',
  LOGOUT:        'bg-slate-100   text-slate-600',
  PASSWORDRESET: 'bg-amber-100   text-amber-700',
  APPROVE:       'bg-teal-100    text-teal-700',
  REJECT:        'bg-orange-100  text-orange-700',
};

const MODULE_COLORS: Record<string, string> = {
  Budget:       'text-blue-700    bg-blue-50    border-blue-100',
  Expense:      'text-emerald-700 bg-emerald-50 border-emerald-100',
  Category:     'text-amber-700   bg-amber-50   border-amber-100',
  Department:   'text-cyan-700    bg-cyan-50    border-cyan-100',
  User:         'text-purple-700  bg-purple-50  border-purple-100',
  Notification: 'text-pink-700    bg-pink-50    border-pink-100',
  Auth:         'text-indigo-700  bg-indigo-50  border-indigo-100',
  System:       'text-slate-700   bg-slate-50   border-slate-100',
};

const PAGE_SIZE = 10;

function getModuleColor(module: string) {
  return MODULE_COLORS[module] ?? 'text-gray-700 bg-gray-50 border-gray-100';
}
function getActionColor(action: string) {
  return ACTION_COLORS[action?.toUpperCase()] ?? 'bg-gray-100 text-gray-600';
}
function userInitials(name: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name[0].toUpperCase();
}

// ── Component ────────────────────────────────────────────────────────────────

export default function AuditLogsPage() {
  // Server pagination state
  const [logs,       setLogs]       = useState<AuditLog[]>([]);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');

  // Local filter state (applied client-side within the current page)
  const [search,       setSearch]       = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  // Track if a refresh is happening (spinner on button)
  const [refreshing, setRefreshing] = useState(false);

  // Keep a ref to cancel stale fetches
  const fetchId = useRef(0);

  // ── Fetch page from API ──────────────────────────────────────────────────
  const fetchPage = useCallback(async (pageNum: number, silent = false) => {
    const id = ++fetchId.current;
    if (!silent) setLoading(true);
    setError('');
    try {
      const result = await apiGetAuditLogs(pageNum, PAGE_SIZE);
      if (id !== fetchId.current) return; // stale
      setLogs(result.data);
      setTotalPages(result.totalPages || 1);
      setTotalCount(result.totalCount || result.data.length);
      setPage(pageNum);
    } catch (err: any) {
      if (id !== fetchId.current) return;
      setError(err.message || 'Failed to load audit logs');
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPage(1); }, [fetchPage]);

  const handlePageChange = (p: number) => {
    if (p < 1 || p > totalPages || p === page) return;
    fetchPage(p);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchPage(page, true);
      toast.success('Audit logs refreshed');
    } catch {
      toast.error('Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  };

  // ── Client-side filter within current page ───────────────────────────────
  const filtered = logs.filter((log) => {
    const s = search.toLowerCase();
    return (
      (!search ||
        (log.details  || '').toLowerCase().includes(s) ||
        (log.userName || '').toLowerCase().includes(s) ||
        (log.module   || '').toLowerCase().includes(s) ||
        (log.action   || '').toLowerCase().includes(s)) &&
      (!moduleFilter || log.module === moduleFilter) &&
      (!actionFilter || log.action === actionFilter)
    );
  });

  // Unique values from current page (for dropdowns)
  const uniqueModules = [...new Set(logs.map((l) => l.module).filter(Boolean))].sort();
  const uniqueActions = [...new Set(logs.map((l) => l.action).filter(Boolean))].sort();

  // ── Stats from current page ──────────────────────────────────────────────
  const STAT_ACTIONS = [
    { action: 'CREATE', label: 'Created', bg: 'bg-emerald-50 border-emerald-100', text: 'text-emerald-700' },
    { action: 'UPDATE', label: 'Updated', bg: 'bg-blue-50    border-blue-100',    text: 'text-blue-700'    },
    { action: 'DELETE', label: 'Deleted', bg: 'bg-red-50     border-red-100',     text: 'text-red-700'     },
    { action: 'LOGIN',  label: 'Logins',  bg: 'bg-purple-50  border-purple-100',  text: 'text-purple-700'  },
  ];

  // ── Export current page ──────────────────────────────────────────────────
  const handleExport = () => {
    if (!filtered.length) { toast.error('Nothing to export'); return; }
    const header = ['Timestamp', 'User', 'Action', 'Module', 'Details'];
    const rows = filtered.map((l) => [
      new Date(l.createdAt).toISOString(),
      l.userName,
      l.action,
      l.module,
      `"${(l.details || '').replace(/"/g, '""')}"`,
    ]);
    const csv  = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `audit-logs-page${page}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Page exported');
  };

  // ── Pagination helpers ───────────────────────────────────────────────────
  const pageNums = (() => {
    const delta = 2;
    const range: number[] = [];
    const start = Math.max(1, page - delta);
    const end   = Math.min(totalPages, page + delta);
    if (start > 1) { range.push(1); if (start > 2) range.push(-1); }
    for (let i = start; i <= end; i++) range.push(i);
    if (end < totalPages) { if (end < totalPages - 1) range.push(-1); range.push(totalPages); }
    return range;
  })();

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <ClipboardList size={20} className="text-blue-600" /> Audit Logs
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            System activity and change history
            {totalCount > 0 && ` · ${totalCount} total entr${totalCount === 1 ? 'y' : 'ies'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stats (from current page) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {STAT_ACTIONS.map(({ action, label, bg, text }) => (
          <div key={action} className={`border rounded-xl p-4 ${bg}`}>
            <p className={`text-2xl font-bold ${text}`}>
              {logs.filter((l) => l.action === action).length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{label} <span className="text-slate-400">(this page)</span></p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-52">
          <Search size={14} className="text-slate-400 flex-shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, action, module, details…"
            className="text-sm flex-1 outline-none text-slate-700 placeholder-slate-400 bg-transparent"
          />
          {search && (
            <button onClick={() => setSearch('')}>
              <X size={13} className="text-slate-400 hover:text-slate-600" />
            </button>
          )}
        </div>

        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none"
        >
          <option value="">All Modules</option>
          {uniqueModules.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none"
        >
          <option value="">All Actions</option>
          {uniqueActions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>

        {(search || moduleFilter || actionFilter) && (
          <button
            onClick={() => { setSearch(''); setModuleFilter(''); setActionFilter(''); }}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 px-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={13} /> Clear filters
          </button>
        )}
      </div>

      {/* Error */}
      {error && !loading && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5 text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => fetchPage(page)} className="ml-auto text-xs underline hover:no-underline">
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Timestamp', 'User', 'Action', 'Module', 'Details'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <Loader2 size={28} className="mx-auto mb-2 text-blue-400 animate-spin" />
                    <p className="text-slate-400 text-sm">Loading audit logs…</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <ClipboardList size={32} className="mx-auto mb-3 text-slate-200" />
                    <p className="text-slate-500 text-sm font-medium">No audit logs found</p>
                    <p className="text-slate-400 text-xs mt-1">
                      {search || moduleFilter || actionFilter
                        ? 'Try clearing your filters.'
                        : 'Audit logs will appear here as actions are performed.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Timestamp */}
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      <p className="font-medium text-slate-700">
                        {new Date(log.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </p>
                      <p className="text-slate-400 mt-0.5">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: '2-digit', minute: '2-digit', second: '2-digit',
                        })}
                      </p>
                    </td>

                    {/* User */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-400 to-slate-600 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-white">{userInitials(log.userName)}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-800 whitespace-nowrap">
                          {log.userName || '—'}
                        </p>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>

                    {/* Module */}
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${getModuleColor(log.module)}`}>
                        {log.module || 'System'}
                      </span>
                    </td>

                    {/* Details */}
                    <td className="px-4 py-3 text-sm text-slate-600 max-w-xs">
                      {log.details
                        ? <p className="truncate" title={log.details}>{log.details}</p>
                        : <span className="text-slate-300 italic text-xs">—</span>
                      }
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        {!loading && totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500 whitespace-nowrap">
              Page <span className="font-semibold text-slate-700">{page}</span> of{' '}
              <span className="font-semibold text-slate-700">{totalPages}</span>
              {totalCount > 0 && (
                <> · <span className="font-semibold text-slate-700">{totalCount}</span> total records</>
              )}
            </p>

            <div className="flex items-center gap-1">
              {/* Prev */}
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 transition-colors"
                title="Previous page"
              >
                <ChevronLeft size={13} />
              </button>

              {/* Page numbers with ellipsis */}
              {pageNums.map((p, idx) =>
                p === -1 ? (
                  <span key={`ellipsis-${idx}`} className="w-7 h-7 flex items-center justify-center text-slate-400 text-xs">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    onClick={() => handlePageChange(p)}
                    className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                      p === page
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}

              {/* Next */}
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-40 transition-colors"
                title="Next page"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
