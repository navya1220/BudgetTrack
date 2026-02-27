import React, { useState } from 'react';
import {
  Plus, Search, X, Eye, Edit2, Trash2,
  ChevronLeft, ChevronRight, Wallet, TrendingUp, Coins, Clock, Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { StatusBadge } from '../components/shared/StatusBadge';
import { TablePagination } from '../components/shared/TablePagination';
import type { Budget } from '../types';
import { toast } from 'sonner';

const BUDGET_STATUSES = [
  { label: 'Active', value: '1' },
  { label: 'Closed', value: '2' },
];

const EMPTY_FORM = {
  code: '', title: '', department: '', amountAllocated: '',
  startDate: '', endDate: '', notes: '', status: '1',
};

const fmt = (n: number) => `${n.toLocaleString()}`;
const util = (b: Budget) =>
  b.amountAllocated > 0 ? ((b.amountSpent / b.amountAllocated) * 100).toFixed(1) : '0';

export default function BudgetsPage() {
  const { currentUser } = useAuth();
  const { budgets, departments, dataLoading, doCreateBudget, doUpdateBudget, doDeleteBudget } = useAppData();

  const [search,          setSearch]          = useState('');
  const [statusFilter,    setStatusFilter]    = useState('');
  const [deptFilter,      setDeptFilter]      = useState('');
  const [page,            setPage]            = useState(1);
  const [pageSize,        setPageSize]        = useState(7);
  const [drawerOpen,      setDrawerOpen]      = useState(false);
  const [viewDrawerOpen,  setViewDrawerOpen]  = useState(false);
  const [deleteDialogOpen,setDeleteDialogOpen]= useState(false);
  const [selectedBudget,  setSelectedBudget]  = useState<Budget | null>(null);
  const [form,            setForm]            = useState(EMPTY_FORM);
  const [formErrors,      setFormErrors]      = useState<Record<string, string>>({});
  const [submitting,      setSubmitting]      = useState(false);

  const PAGE_SIZE = pageSize;
  const isAdmin  = currentUser?.role === 'Admin';
  const canEdit  = currentUser?.role === 'Manager';

  const filtered = budgets.filter((b) => {
    const s = search.toLowerCase();
    const matchStatus = !statusFilter ||
      (statusFilter === '1' && b.status === 'Active') ||
      (statusFilter === '2' && b.status === 'Closed');
    return (
      (!search || b.title.toLowerCase().includes(s) || b.code.toLowerCase().includes(s) || b.department.toLowerCase().includes(s)) &&
      matchStatus &&
      (!deptFilter || b.department === deptFilter)
    );
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setSelectedBudget(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setDrawerOpen(true);
  };

  const openEdit = (b: Budget) => {
    setSelectedBudget(b);
    setForm({
      code: b.code, title: b.title, department: b.department,
      amountAllocated: String(b.amountAllocated),
      startDate: b.startDate, endDate: b.endDate,
      notes: b.notes || '',
      status: b.status === 'Active' ? '1' : '2',
    });
    setFormErrors({});
    setDrawerOpen(true);
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.code.trim())        errors.code       = 'Budget code is required';
    if (!form.title.trim())       errors.title      = 'Title is required';
    if (!form.department)         errors.department = 'Department is required';
    if (!form.amountAllocated || isNaN(Number(form.amountAllocated)) || Number(form.amountAllocated) <= 0)
      errors.amountAllocated = 'Valid amount required';
    if (!form.startDate) errors.startDate = 'Start date required';
    if (!form.endDate)   errors.endDate   = 'End date required';
    if (form.startDate && form.endDate && form.startDate > form.endDate)
      errors.endDate = 'End date must be after start date';
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validate();
    if (Object.keys(errors).length) { setFormErrors(errors); return; }

    setSubmitting(true);
    try {
      if (selectedBudget) {
        await doUpdateBudget(selectedBudget.id, {
          code:            form.code,
          title:           form.title,
          departmentName:  form.department,
          amountAllocated: Number(form.amountAllocated),
          startDate:       form.startDate,
          endDate:         form.endDate,
          statusNum:       parseInt(form.status),
          notes:           form.notes,
        });
        toast.success('Budget updated successfully');
      } else {
        await doCreateBudget({
          code:            form.code,
          title:           form.title,
          departmentName:  form.department,
          amountAllocated: Number(form.amountAllocated),
          startDate:       form.startDate,
          endDate:         form.endDate,
          notes:           form.notes,
        });
        toast.success('Budget created successfully');
      }
      setDrawerOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedBudget) return;
    setSubmitting(true);
    try {
      await doDeleteBudget(selectedBudget.id);
      setDeleteDialogOpen(false);
      setSelectedBudget(null);
      toast.success('Budget deleted');
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  const activeBudgets  = budgets.filter((b) => b.status === 'Active');
  const totalAllocated = budgets.reduce((s, b) => s + b.amountAllocated, 0);
  const totalSpent     = budgets.reduce((s, b) => s + b.amountSpent, 0);
  const uniqueDepts    = [...new Set(budgets.map((b) => b.department))].sort();
  const deptOptions    = departments.length ? departments.map((d) => d.departmentName) : uniqueDepts;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <Wallet size={20} className="text-blue-600" /> Budgets
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {dataLoading ? 'Loading…' : `${filtered.length} of ${budgets.length} budgets`}
          </p>
        </div>
        {canEdit && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <Plus size={15} /> New Budget
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: <Wallet size={18} className="text-white" />,    label: 'Total Budgets',  value: String(budgets.length),                                                          sub: `${activeBudgets.length} active`,   color: 'bg-blue-600' },
          { icon: <Coins size={18} className="text-white" />, label: 'Total Allocated', value: totalAllocated >= 1e6 ? `${(totalAllocated/1e6).toFixed(1)}M` : `${(totalAllocated/1000).toFixed(0)}K`, sub: 'Across all budgets',    color: 'bg-indigo-600' },
          { icon: <TrendingUp size={18} className="text-white" />, label: 'Total Spent',    value: totalSpent >= 1e6 ? `${(totalSpent/1e6).toFixed(1)}M` : `${(totalSpent/1000).toFixed(0)}K`,             sub: `${totalAllocated > 0 ? ((totalSpent/totalAllocated)*100).toFixed(0) : 0}% util`, color: 'bg-emerald-600' },
          { icon: <Clock size={18} className="text-white" />,     label: 'Remaining',      value: (totalAllocated - totalSpent) >= 1e6 ? `${((totalAllocated-totalSpent)/1e6).toFixed(1)}M` : `${((totalAllocated-totalSpent)/1000).toFixed(0)}K`, sub: 'Available',        color: 'bg-amber-500' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center flex-shrink-0`}>{s.icon}</div>
            <div>
              <p className="text-xs text-slate-500">{s.label}</p>
              <p className="text-lg font-bold text-slate-800">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-52">
          <Search size={14} className="text-slate-400 flex-shrink-0" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search title, code, department…"
            className="text-sm flex-1 outline-none text-slate-700 placeholder-slate-400 bg-transparent"
          />
          {search && <button onClick={() => { setSearch(''); setPage(1); }}><X size={13} className="text-slate-400 hover:text-slate-600" /></button>}
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Statuses</option>
          {BUDGET_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Departments</option>
          {uniqueDepts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {(search || statusFilter || deptFilter) && (
          <button onClick={() => { setSearch(''); setStatusFilter(''); setDeptFilter(''); setPage(1); }}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 px-2">
            <X size={13} /> Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['Budget Code', 'Title / Creator', 'Department', 'Allocated', 'Spent', 'Utilization', 'Status', 'Period', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataLoading ? (
                <tr><td colSpan={9} className="px-4 py-16 text-center">
                  <Loader2 size={28} className="mx-auto mb-2 text-blue-400 animate-spin" />
                  <p className="text-slate-400 text-sm">Loading budgets…</p>
                </td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-16 text-center">
                  <Wallet size={32} className="mx-auto mb-3 text-slate-200" />
                  <p className="text-slate-500 text-sm font-medium">No budgets found</p>
                  <p className="text-slate-400 text-xs mt-1">Try adjusting your search or filters</p>
                </td></tr>
              ) : paginated.map((b) => {
                const pct = Number(util(b));
                const barColor  = pct > 90 ? 'bg-red-500'   : pct > 70 ? 'bg-amber-500' : 'bg-blue-500';
                const textColor = pct > 90 ? 'text-red-600' : pct > 70 ? 'text-amber-600' : 'text-slate-600';
                return (
                  <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3 text-xs font-mono text-blue-700 font-semibold whitespace-nowrap">{b.code}</td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-slate-800 max-w-48 truncate">{b.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">by {b.managerName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full whitespace-nowrap">{b.department}</span>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-800 whitespace-nowrap">{fmt(b.amountAllocated)}</td>
                    <td className="px-4 py-3 text-sm text-slate-700 whitespace-nowrap">{fmt(b.amountSpent)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                        <span className={`text-xs font-semibold ${textColor}`}>{pct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      <p>{b.startDate}</p>
                      <p className="text-slate-400">→ {b.endDate}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => { setSelectedBudget(b); setViewDrawerOpen(true); }}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-600 transition-colors" title="View">
                          <Eye size={13} />
                        </button>
                        {canEdit && (
                          <>
                            <button onClick={() => openEdit(b)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition-colors" title="Edit">
                              <Edit2 size={13} />
                            </button>
                            <button onClick={() => { setSelectedBudget(b); setDeleteDialogOpen(true); }}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400 transition-colors" title="Delete">
                              <Trash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <TablePagination
            page={page}
            totalPages={Math.max(1, totalPages)}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
          />
        )}
      </div>

      {/* Create / Edit Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="font-semibold text-slate-800">{selectedBudget ? 'Edit Budget' : 'Create Budget'}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedBudget ? `Editing ${selectedBudget.code}` : 'Fill in the details below'}</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4 flex-1">
              {[
                { key: 'code',  label: 'Budget Code', placeholder: 'e.g. BT2601' },
                { key: 'title', label: 'Title',        placeholder: 'Budget title' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{label} <span className="text-red-500">*</span></label>
                  <input
                    value={(form as any)[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${formErrors[key] ? 'border-red-300 focus:ring-2 focus:ring-red-100' : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'}`}
                  />
                  {formErrors[key] && <p className="text-red-500 text-xs mt-1">{formErrors[key]}</p>}
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Department <span className="text-red-500">*</span></label>
                <select value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${formErrors.department ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'}`}>
                  <option value="">Select department</option>
                  {deptOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {formErrors.department && <p className="text-red-500 text-xs mt-1">{formErrors.department}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount Allocated <span className="text-red-500">*</span></label>
                <input type="number" value={form.amountAllocated}
                  onChange={(e) => setForm((f) => ({ ...f, amountAllocated: e.target.value }))}
                  placeholder="e.g. 500000"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${formErrors.amountAllocated ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'}`}
                />
                {formErrors.amountAllocated && <p className="text-red-500 text-xs mt-1">{formErrors.amountAllocated}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date <span className="text-red-500">*</span></label>
                  <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.startDate ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                  {formErrors.startDate && <p className="text-red-500 text-xs mt-1">{formErrors.startDate}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">End Date <span className="text-red-500">*</span></label>
                  <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.endDate ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                  {formErrors.endDate && <p className="text-red-500 text-xs mt-1">{formErrors.endDate}</p>}
                </div>
              </div>
              {selectedBudget && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                  <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400">
                    {BUDGET_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={3} placeholder="Optional notes or description"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 resize-none" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setDrawerOpen(false)}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                {submitting ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : (selectedBudget ? 'Save Changes' : 'Create Budget')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Drawer */}
      {viewDrawerOpen && selectedBudget && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setViewDrawerOpen(false)} />
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-semibold text-slate-800">Budget Details</h2>
              <button onClick={() => setViewDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-blue-700 text-sm font-semibold">{selectedBudget.code}</p>
                  <h3 className="font-semibold text-slate-800 mt-0.5">{selectedBudget.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedBudget.department}</p>
                </div>
                <StatusBadge status={selectedBudget.status} size="md" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                  <p className="text-xs text-blue-600">Allocated</p>
                  <p className="font-bold text-blue-700 text-sm">{fmt(selectedBudget.amountAllocated)}</p>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                  <p className="text-xs text-emerald-600">Spent</p>
                  <p className="font-bold text-emerald-700 text-sm">{fmt(selectedBudget.amountSpent)}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                  <p className="text-xs text-slate-500">Remaining</p>
                  <p className="font-bold text-slate-700 text-sm">{fmt(selectedBudget.amountAllocated - selectedBudget.amountSpent)}</p>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Utilization</span>
                  <span className="font-semibold text-slate-700">{util(selectedBudget)}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${Number(util(selectedBudget)) > 90 ? 'bg-red-500' : Number(util(selectedBudget)) > 70 ? 'bg-amber-500' : 'bg-blue-500'}`}
                    style={{ width: `${Math.min(Number(util(selectedBudget)), 100)}%` }} />
                </div>
              </div>
              <div className="space-y-0">
                {(() => {
                  const isClosed     = selectedBudget.status === 'Closed';
                  const isOverBudget = selectedBudget.amountSpent > selectedBudget.amountAllocated;
                  const today        = new Date();
                  const endDt        = new Date(selectedBudget.endDate);
                  const daysLeft     = Math.ceil((endDt.getTime() - today.getTime()) / 86_400_000);
                  const daysLabel    = isClosed
                    ? 'Budget Closed'
                    : daysLeft <= 0
                      ? `Expired (${Math.abs(daysLeft)}d ago)`
                      : `${daysLeft} days left`;
                  const daysColor    = isClosed || daysLeft <= 0 ? 'text-red-600' : daysLeft <= 7 ? 'text-amber-600' : 'text-emerald-600';

                  const rows: { label: string; value: string; color?: string }[] = [
                    { label: 'Created By',     value: selectedBudget.managerName },
                    { label: 'Start Date',     value: selectedBudget.startDate },
                    { label: 'End Date',       value: selectedBudget.endDate,   color: isClosed ? 'text-red-600' : undefined },
                    { label: 'Days Remaining', value: daysLabel,                color: daysColor },
                    { label: 'Is Over Budget', value: isOverBudget ? 'Yes' : 'No', color: isOverBudget ? 'text-red-600 font-semibold' : 'text-emerald-600' },
                    { label: 'Created At',     value: new Date(selectedBudget.createdAt).toLocaleDateString() },
                    { label: 'Last Updated',   value: new Date(selectedBudget.updatedAt).toLocaleDateString() },
                  ];

                  return rows.map(({ label, value, color }) => (
                    <div key={label} className={`flex items-center justify-between py-3 border-b last:border-0 ${isClosed ? 'border-red-100' : 'border-slate-100'}`}>
                      <span className="text-sm text-slate-500">{label}</span>
                      <span className={`text-sm font-medium ${color ?? 'text-slate-800'}`}>{value}</span>
                    </div>
                  ));
                })()}
                {selectedBudget.notes && (
                  <div className="pt-3">
                    <p className="text-xs text-slate-500 mb-1">Notes</p>
                    <p className="text-sm text-slate-700">{selectedBudget.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {deleteDialogOpen && selectedBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={20} className="text-red-600" />
            </div>
            <h3 className="text-center font-semibold text-slate-800 mb-1">Delete Budget?</h3>
            <p className="text-center text-sm text-slate-500 mb-6">
              Delete <strong className="text-slate-700">"{selectedBudget.title}"</strong> ({selectedBudget.code})?
              This will soft-delete the budget and close all associated data.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteDialogOpen(false)} disabled={submitting}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                {submitting ? <Loader2 size={14} className="animate-spin" /> : null} Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}