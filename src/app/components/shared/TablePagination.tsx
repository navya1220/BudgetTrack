import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  /** Set true when inside a table card (adds border-top, no outer margin) */
  variant?: 'card' | 'standalone';
}

const DEFAULT_OPTIONS = [7, 10, 20];

export function TablePagination({
  page,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_OPTIONS,
  variant = 'card',
}: TablePaginationProps) {
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));

  const from = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to   = Math.min(safePage * pageSize, totalItems);

  // Build page button range with ellipsis
  const pageButtons: (number | '...')[] = (() => {
    const range: (number | '...')[] = [];
    const delta = 2;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= safePage - delta && i <= safePage + delta)) {
        range.push(i);
      } else if (range[range.length - 1] !== '...') {
        range.push('...');
      }
    }
    return range;
  })();

  const btnBase =
    'w-7 h-7 flex items-center justify-center rounded-lg text-xs font-medium transition-colors';
  const navBtn =
    'p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors';

  const wrapperClass =
    variant === 'card'
      ? 'px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3'
      : 'flex flex-wrap items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-100';

  return (
    <div className={wrapperClass}>
      {/* Left: rows per page + count */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span>Rows per page:</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 outline-none cursor-pointer hover:border-blue-300 transition-colors"
        >
          {pageSizeOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <span className="ml-1 text-slate-400">
          Showing <span className="font-medium text-slate-600">{from}–{to}</span> of{' '}
          <span className="font-medium text-slate-600">{totalItems}</span>
        </span>
      </div>

      {/* Center/Right: page navigation */}
      <div className="flex items-center gap-1">
        {/* First */}
        <button
          onClick={() => onPageChange(1)}
          disabled={safePage === 1}
          className={navBtn}
          title="First page"
        >
          <ChevronsLeft size={14} />
        </button>

        {/* Prev */}
        <button
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage === 1}
          className={navBtn}
          title="Previous page"
        >
          <ChevronLeft size={14} />
        </button>

        {/* Page buttons */}
        {pageButtons.map((btn, idx) =>
          btn === '...' ? (
            <span
              key={`ellipsis-${idx}`}
              className="w-7 h-7 flex items-center justify-center text-slate-400 text-xs select-none"
            >
              …
            </span>
          ) : (
            <button
              key={btn}
              onClick={() => onPageChange(btn as number)}
              className={`${btnBase} ${
                btn === safePage
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {btn}
            </button>
          )
        )}

        {/* Next */}
        <button
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage === totalPages || totalPages === 0}
          className={navBtn}
          title="Next page"
        >
          <ChevronRight size={14} />
        </button>

        {/* Last */}
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={safePage === totalPages || totalPages === 0}
          className={navBtn}
          title="Last page"
        >
          <ChevronsRight size={14} />
        </button>
      </div>

      {/* Right: page info */}
      <p className="text-xs text-slate-400">
        Page <span className="font-medium text-slate-500">{safePage}</span> of{' '}
        <span className="font-medium text-slate-500">{Math.max(1, totalPages)}</span>
      </p>
    </div>
  );
}
