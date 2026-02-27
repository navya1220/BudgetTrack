import React from 'react';
import type { BudgetStatus, ExpenseStatus } from '../../types';

type Status = BudgetStatus | ExpenseStatus | 'Active' | 'Inactive' | string;

interface StatusBadgeProps {
  status: Status;
  size?: 'sm' | 'md';
}

const STATUS_STYLES: Record<string, string> = {
  // Budget statuses
  Draft: 'bg-slate-100 text-slate-700 border border-slate-200',
  Active: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Closed: 'bg-red-50 text-red-700 border border-red-200',
  Suspended: 'bg-amber-50 text-amber-700 border border-amber-200',
  // Expense statuses
  Pending: 'bg-blue-50 text-blue-700 border border-blue-200',
  Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border border-red-200',
  Cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
  // User statuses
  Inactive: 'bg-gray-100 text-gray-500 border border-gray-200',
};

const STATUS_DOTS: Record<string, string> = {
  Draft: 'bg-slate-400',
  Active: 'bg-emerald-500',
  Closed: 'bg-red-500',
  Suspended: 'bg-amber-500',
  Pending: 'bg-blue-500',
  Approved: 'bg-emerald-500',
  Rejected: 'bg-red-500',
  Cancelled: 'bg-slate-400',
  Inactive: 'bg-gray-400',
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] || 'bg-gray-100 text-gray-600 border border-gray-200';
  const dot = STATUS_DOTS[status] || 'bg-gray-400';
  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${padding} ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}