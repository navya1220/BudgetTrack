import React, { useState } from 'react';
import {
  Plus, Search, X, Eye, CheckCircle, XCircle, Receipt,
  ChevronLeft, ChevronRight, Coins, Clock, AlertCircle, Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { StatusBadge } from '../components/shared/StatusBadge';
import { TablePagination } from '../components/shared/TablePagination';
import type { Expense } from '../types';
import { toast } from 'sonner';

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];
const EMPTY_FORM = { budgetId: '', categoryId: '', description: '', amount: '', expenseDate: '', merchantName: '' };
const fmt = (n: number) => `${n.toLocaleString()}`;

export default function ExpensesPage() {
  const { currentUser } = useAuth();
  const { expenses, budgets, categories, dataLoading, doCreateExpense, doApproveExpense, doRejectExpense } = useAppData();

  const [search,          setSearch]          = useState('');
  const [statusFilter,    setStatusFilter]    = useState('');
  const [categoryFilter,  setCategoryFilter]  = useState('');
  const [page,            setPage]            = useState(1);
  const [pageSize,        setPageSize]        = useState(7);
  const [drawerOpen,      setDrawerOpen]      = useState(false);
  const [viewDrawerOpen,  setViewDrawerOpen]  = useState(false);
  const [statusDialogOpen,setStatusDialogOpen]= useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [statusAction,    setStatusAction]    = useState<'Approved' | 'Rejected'>('Approved');
  const [statusComment,   setStatusComment]   = useState('');
  const [statusReason,    setStatusReason]    = useState('');
  const [form,            setForm]            = useState(EMPTY_FORM);
  const [formErrors,      setFormErrors]      = useState<Record<string, string>>({});
  const [submitting,      setSubmitting]      = useState(false);

  const PAGE_SIZE  = pageSize;
  const role       = currentUser?.role;
  const isManager  = role === 'Manager';
  const isEmployee = role === 'Employee';

  const filtered = expenses.filter((e) => {
    const s = search.toLowerCase();
    return (
      (!search ||
        e.description.toLowerCase().includes(s) ||
        e.merchantName.toLowerCase().includes(s) ||
        e.submittedByName.toLowerCase().includes(s) ||
        e.budgetCode.toLowerCase().includes(s)) &&
      (!statusFilter   || e.status === statusFilter) &&
      (!categoryFilter || e.categoryId === categoryFilter) &&
      (!isEmployee     || e.submittedBy === currentUser?.id)
    );
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const myExpenses   = isEmployee ? expenses.filter((e) => e.submittedBy === currentUser?.id) : expenses;
  const pendingCount = myExpenses.filter((e) => e.status === 'Pending').length;
  const approvedCount= myExpenses.filter((e) => e.status === 'Approved').length;
  const totalAmount  = myExpenses.reduce((s, e) => s + e.amount, 0);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.budgetId)    errors.budgetId    = 'Budget required';
    if (!form.categoryId)  errors.categoryId  = 'Category required';
    if (!form.description.trim()) errors.description = 'Description required';
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      errors.amount = 'Valid amount required';
    if (!form.expenseDate) errors.expenseDate = 'Date required';
    if (!form.merchantName.trim()) errors.merchantName = 'Merchant name required';
    return errors;
  };

  const handleSubmit = async () => {
    const errors = validate();
    if (Object.keys(errors).length) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await doCreateExpense({
        budgetId:    form.budgetId,
        categoryId:  form.categoryId,
        description: form.description,
        amount:      Number(form.amount),
        merchantName:form.merchantName,
        expenseDate: form.expenseDate,
      });
      setDrawerOpen(false);
      setForm(EMPTY_FORM);
      toast.success('Expense submitted successfully');
    } catch (err: any) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedExpense) return;
    setSubmitting(true);
    try {
      if (statusAction === 'Approved') {
        await doApproveExpense(selectedExpense.id, statusComment);
        toast.success('Expense approved');
      } else {
        await doRejectExpense(selectedExpense.id, statusReason);
        toast.success('Expense rejected');
      }
      setStatusDialogOpen(false);
      setStatusComment('');
      setStatusReason('');
    } catch (err: any) {
      toast.error(err.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const openStatusDialog = (expense: Expense, action: 'Approved' | 'Rejected') => {
    setSelectedExpense(expense);
    setStatusAction(action);
    setStatusComment('');
    setStatusReason('');
    setStatusDialogOpen(true);
  };

  const activeBudgets = budgets.filter((b) => b.status === 'Active');

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <Receipt size={20} className="text-blue-600" /> Expenses
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {dataLoading ? 'Loading…' : `${filtered.length} of ${isEmployee ? myExpenses.length : expenses.length} expenses`}
          </p>
        </div>
        {isEmployee && (
          <button
            onClick={() => { setForm(EMPTY_FORM); setFormErrors({}); setDrawerOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <Plus size={15} /> Submit Expense
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: <Receipt size={18} className="text-white" />,      label: isEmployee ? 'My Expenses' : 'Total Expenses', value: String(isEmployee ? myExpenses.length : expenses.length), sub: 'All time',       color: 'bg-blue-600' },
          { icon: <Clock size={18} className="text-white" />,         label: 'Pending',  value: String(pendingCount),  sub: 'Awaiting review', color: 'bg-amber-500' },
          { icon: <CheckCircle size={18} className="text-white" />,   label: 'Approved', value: String(approvedCount), sub: 'This period',     color: 'bg-emerald-600' },
          { icon: <Coins size={18} className="text-white" />,    label: 'Total Amount', value: totalAmount >= 1e6 ? `${(totalAmount/1e6).toFixed(1)}M` : `${(totalAmount/1000).toFixed(0)}K`, sub: 'All expenses', color: 'bg-indigo-600' },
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
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search description, merchant, employee…"
            className="text-sm flex-1 outline-none text-slate-700 placeholder-slate-400 bg-transparent" />
          {search && <button onClick={() => { setSearch(''); setPage(1); }}><X size={13} className="text-slate-400" /></button>}
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {(search || statusFilter || categoryFilter) && (
          <button onClick={() => { setSearch(''); setStatusFilter(''); setCategoryFilter(''); setPage(1); }}
            className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 px-2">
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {['#', 'Title', 'Budget', 'Category', 'Amount', 'Date', 'Submitted By', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataLoading ? (
                <tr><td colSpan={9} className="px-4 py-16 text-center">
                  <Loader2 size={28} className="mx-auto mb-2 text-blue-400 animate-spin" />
                  <p className="text-slate-400 text-sm">Loading expenses…</p>
                </td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-16 text-center">
                  <Receipt size={32} className="mx-auto mb-3 text-slate-200" />
                  <p className="text-slate-500 text-sm font-medium">No expenses found</p>
                  <p className="text-slate-400 text-xs mt-1">Try adjusting your filters</p>
                </td></tr>
              ) : paginated.map((e, idx) => (
                <tr key={e.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-400">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-slate-800 max-w-44 truncate">{e.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{e.merchantName}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-mono text-blue-700 font-semibold">{e.budgetCode}</p>
                    <p className="text-xs text-slate-400 max-w-32 truncate">{e.budgetTitle}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full whitespace-nowrap">{e.categoryName}</span>
                  </td>
                  <td className="px-4 py-3 text-sm font-bold text-slate-800 whitespace-nowrap">{fmt(e.amount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{e.expenseDate}</td>
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-slate-700">{e.submittedByName}</p>
                    <p className="text-xs text-slate-400">{new Date(e.submittedAt).toLocaleDateString()}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setSelectedExpense(e); setViewDrawerOpen(true); }}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-600 transition-colors">
                        <Eye size={13} />
                      </button>
                      {isManager && e.status === 'Pending' && (
                        <>
                          <button onClick={() => openStatusDialog(e, 'Approved')}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-emerald-50 text-emerald-600 transition-colors" title="Approve">
                            <CheckCircle size={13} />
                          </button>
                          <button onClick={() => openStatusDialog(e, 'Rejected')}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-500 transition-colors" title="Reject">
                            <XCircle size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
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

      {/* Submit Expense Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="font-semibold text-slate-800">Submit Expense</h2>
                <p className="text-xs text-slate-500 mt-0.5">Fill in all required details</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4 flex-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Budget <span className="text-red-500">*</span></label>
                <select value={form.budgetId} onChange={(e) => setForm((f) => ({ ...f, budgetId: e.target.value }))}
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.budgetId ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`}>
                  <option value="">Select budget</option>
                  {activeBudgets.map((b) => <option key={b.id} value={b.id}>{b.code} – {b.title}</option>)}
                </select>
                {formErrors.budgetId && <p className="text-red-500 text-xs mt-1">{formErrors.budgetId}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Category <span className="text-red-500">*</span></label>
                <select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.categoryId ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`}>
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {formErrors.categoryId && <p className="text-red-500 text-xs mt-1">{formErrors.categoryId}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Title / Description <span className="text-red-500">*</span></label>
                <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2} placeholder="Describe the expense"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none resize-none ${formErrors.description ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                {formErrors.description && <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount <span className="text-red-500">*</span></label>
                  <input type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.amount ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                  {formErrors.amount && <p className="text-red-500 text-xs mt-1">{formErrors.amount}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Expense Date <span className="text-red-500">*</span></label>
                  <input type="date" value={form.expenseDate} onChange={(e) => setForm((f) => ({ ...f, expenseDate: e.target.value }))}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.expenseDate ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                  {formErrors.expenseDate && <p className="text-red-500 text-xs mt-1">{formErrors.expenseDate}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Merchant Name <span className="text-red-500">*</span></label>
                <input value={form.merchantName} onChange={(e) => setForm((f) => ({ ...f, merchantName: e.target.value }))}
                  placeholder="e.g. Amazon, Delta Airlines"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.merchantName ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`} />
                {formErrors.merchantName && <p className="text-red-500 text-xs mt-1">{formErrors.merchantName}</p>}
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                <p className="text-xs text-blue-700">Your manager will be notified of this expense submission for approval.</p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setDrawerOpen(false)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleSubmit} disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                {submitting ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : 'Submit Expense'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Drawer */}
      {viewDrawerOpen && selectedExpense && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setViewDrawerOpen(false)} />
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-semibold text-slate-800">Expense Details</h2>
              <button onClick={() => setViewDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-slate-800">{selectedExpense.description}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{selectedExpense.merchantName}</p>
                </div>
                <StatusBadge status={selectedExpense.status} size="md" />
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 text-center">
                <p className="text-3xl font-black text-blue-700">{selectedExpense.amount.toLocaleString()}</p>
                <p className="text-xs text-blue-600 mt-0.5">{selectedExpense.expenseDate}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Budget Code',   value: selectedExpense.budgetCode },
                  { label: 'Category',      value: selectedExpense.categoryName },
                  { label: 'Submitted By',  value: selectedExpense.submittedByName },
                  { label: 'Submitted At',  value: new Date(selectedExpense.submittedAt).toLocaleDateString() },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-slate-50 rounded-lg p-3">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="text-sm font-medium text-slate-800 mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
              {selectedExpense.reviewedByName && (
                <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-medium text-slate-500">Reviewed by {selectedExpense.reviewedByName}</p>
                  {selectedExpense.comments && <p className="text-sm text-slate-700 flex items-start gap-2"><span>💬</span> {selectedExpense.comments}</p>}
                  {selectedExpense.reason && <p className="text-sm text-red-600 flex items-start gap-2"><AlertCircle size={14} className="flex-shrink-0 mt-0.5" /> {selectedExpense.reason}</p>}
                </div>
              )}
              {isManager && selectedExpense.status === 'Pending' && (
                <div className="flex gap-2 pt-2">
                  <button onClick={() => { setViewDrawerOpen(false); openStatusDialog(selectedExpense, 'Approved'); }}
                    className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium">
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button onClick={() => { setViewDrawerOpen(false); openStatusDialog(selectedExpense, 'Rejected'); }}
                    className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium">
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Approve / Reject Dialog */}
      {statusDialogOpen && selectedExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setStatusDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${statusAction === 'Approved' ? 'bg-emerald-100' : 'bg-red-100'}`}>
              {statusAction === 'Approved'
                ? <CheckCircle size={20} className="text-emerald-600" />
                : <XCircle    size={20} className="text-red-600" />}
            </div>
            <h3 className="text-center font-semibold text-slate-800 mb-1">{statusAction === 'Approved' ? 'Approve' : 'Reject'} Expense</h3>
            <p className="text-center text-sm text-slate-500 mb-4">
              <strong>{selectedExpense.description}</strong> — {selectedExpense.amount.toLocaleString()}
            </p>
            {statusAction === 'Approved' ? (
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Comments (optional)</label>
                <textarea value={statusComment} onChange={(e) => setStatusComment(e.target.value)}
                  rows={2} placeholder="Add approval comments…"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none resize-none focus:ring-2 focus:ring-blue-100" />
              </div>
            ) : (
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Rejection Reason (optional)</label>
                <textarea value={statusReason} onChange={(e) => setStatusReason(e.target.value)}
                  rows={2} placeholder="Enter reason for rejection…"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none resize-none focus:ring-2 focus:ring-red-100" />
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => setStatusDialogOpen(false)} disabled={submitting}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleStatusUpdate} disabled={submitting}
                className={`flex-1 px-4 py-2.5 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 ${statusAction === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-60`}>
                {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                Confirm {statusAction === 'Approved' ? 'Approval' : 'Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}