import React, { useState } from 'react';
import {
  Bell, CheckCheck, Loader2, Clock, Check,
  PlusCircle, Upload, CircleCheck, CircleX, Lock, Pencil,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import type { NotificationType } from '../types';
import { toast } from 'sonner';
import { TablePagination } from '../components/shared/TablePagination';

const TYPE_LABELS: Record<NotificationType, string> = {
  budget_created:    'Budget Created',
  expense_submitted: 'Expense Submitted',
  expense_approved:  'Expense Approved',
  expense_rejected:  'Expense Rejected',
  budget_closed:     'Budget Closed',
  budget_updated:    'Budget Updated',
};

const TYPE_COLORS: Record<NotificationType, string> = {
  budget_created:    'bg-blue-100 text-blue-700',
  expense_submitted: 'bg-amber-100 text-amber-700',
  expense_approved:  'bg-emerald-100 text-emerald-700',
  expense_rejected:  'bg-red-100 text-red-700',
  budget_closed:     'bg-slate-100 text-slate-700',
  budget_updated:    'bg-purple-100 text-purple-700',
};

const TYPE_ICON_COLORS: Record<NotificationType, string> = {
  budget_created:    'text-blue-500 bg-blue-50',
  expense_submitted: 'text-amber-500 bg-amber-50',
  expense_approved:  'text-emerald-500 bg-emerald-50',
  expense_rejected:  'text-red-500 bg-red-50',
  budget_closed:     'text-slate-500 bg-slate-100',
  budget_updated:    'text-purple-500 bg-purple-50',
};

function TypeIcon({ type }: { type: NotificationType }) {
  const cls = `w-5 h-5`;
  switch (type) {
    case 'budget_created':    return <PlusCircle  className={cls} />;
    case 'expense_submitted': return <Upload       className={cls} />;
    case 'expense_approved':  return <CircleCheck  className={cls} />;
    case 'expense_rejected':  return <CircleX      className={cls} />;
    case 'budget_closed':     return <Lock         className={cls} />;
    case 'budget_updated':    return <Pencil       className={cls} />;
    default:                  return <Bell         className={cls} />;
  }
}

const formatTime = (dateStr: string) => {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
};

const PAGE_SIZE_OPTIONS = [7, 10, 20];

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead, unreadCount, dataLoading } = useAppData();
  const [typeFilter, setTypeFilter] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const [page, setPage]             = useState(1);
  const [pageSize, setPageSize]     = useState(10);

  const filtered = notifications.filter((n) =>
    !typeFilter || n.type === typeFilter
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const paginated  = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const goTo = (p: number) => setPage(Math.max(1, Math.min(totalPages, p)));

  // Reset to page 1 when filter or pageSize changes
  const handleTypeFilter = (v: string) => { setTypeFilter(v); setPage(1); };
  const handlePageSize   = (v: number) => { setPageSize(v);   setPage(1); };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      toast.success('All notifications marked as read');
    } catch (err: any) {
      toast.error(err.message || 'Failed to mark notifications as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkOne = async (id: string) => {
    await markNotificationRead(id);
  };

  const uniqueTypes = [...new Set(notifications.map((n) => n.type))];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <Bell size={20} className="text-blue-600" /> Notifications
            {unreadCount > 0 && (
              <span className="ml-1 text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Showing {paginated.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length} notifications
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead} disabled={markingAll}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
            {markingAll ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={15} />}
            Mark All Read
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Total',  count: notifications.length,                                                                                 color: 'text-slate-700',   bg: 'bg-slate-50 border-slate-200' },
          { label: 'Unread', count: unreadCount,                                                                                          color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-100' },
          { label: 'Read',   count: notifications.length - unreadCount,                                                                   color: 'text-slate-500',   bg: 'bg-slate-50 border-slate-200' },
          { label: 'Today',  count: notifications.filter((n) => new Date(n.createdAt).toDateString() === new Date().toDateString()).length, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-100' },
        ].map(({ label, count, color, bg }) => (
          <div key={label} className={`border rounded-xl p-4 ${bg}`}>
            <p className={`text-2xl font-bold ${color}`}>{count}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <select value={typeFilter} onChange={(e) => handleTypeFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Types</option>
          {uniqueTypes.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
      </div>

      {/* Notifications List */}
      <div className="space-y-2 min-h-[200px]">
        {dataLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
            <Loader2 size={32} className="mx-auto mb-3 text-blue-400 animate-spin" />
            <p className="text-slate-400 text-sm">Loading notifications…</p>
          </div>
        ) : paginated.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
            <Bell size={36} className="mx-auto mb-3 text-slate-200" />
            <p className="text-slate-600 font-medium">No notifications found</p>
            <p className="text-sm text-slate-400 mt-1">
              {notifications.length === 0 ? 'You have no notifications from the server.' : 'Try adjusting your filters'}
            </p>
          </div>
        ) : paginated.map((n) => (
          <div
            key={n.id}
            className={`bg-white border rounded-xl p-4 flex items-start gap-4 transition-all ${!n.isRead ? 'border-blue-200 bg-blue-50/40' : 'border-slate-200'}`}
          >
            {/* Icon */}
            <div className="flex-shrink-0">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${TYPE_ICON_COLORS[n.type]}`}>
                <TypeIcon type={n.type} />
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {!n.isRead && <span className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0" />}
                <p className={`text-sm font-semibold ${!n.isRead ? 'text-slate-900' : 'text-slate-700'}`}>{n.title}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[n.type]}`}>{TYPE_LABELS[n.type]}</span>
              </div>
              <p className={`text-sm mt-1 leading-relaxed ${!n.isRead ? 'text-slate-700' : 'text-slate-500'}`}>{n.message}</p>

              {/* Timestamp + Mark as read */}
              <div className="flex items-center justify-between mt-2 gap-2">
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock size={11} />
                  <span>{new Date(n.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <span className="mx-1">·</span>
                  <span>{formatTime(n.createdAt)}</span>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => handleMarkOne(n.id)}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
                  >
                    <Check size={12} />
                    Mark as read
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {!dataLoading && filtered.length > 0 && (
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={goTo}
          onPageSizeChange={handlePageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          variant="standalone"
        />
      )}
    </div>
  );
}