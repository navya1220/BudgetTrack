import React, { useState } from 'react';
import {
  Plus, Edit2, Trash2, X, Tag, Search, Package,
  Loader2, CheckCircle2, XCircle, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import type { Category } from '../types';
import { toast } from 'sonner';

const ICON_COLORS = [
  { bg: 'bg-blue-100',   text: 'text-blue-600',   border: 'border-blue-200'   },
  { bg: 'bg-purple-100', text: 'text-purple-600',  border: 'border-purple-200' },
  { bg: 'bg-emerald-100',text: 'text-emerald-600', border: 'border-emerald-200'},
  { bg: 'bg-amber-100',  text: 'text-amber-600',   border: 'border-amber-200'  },
  { bg: 'bg-red-100',    text: 'text-red-600',     border: 'border-red-200'    },
  { bg: 'bg-cyan-100',   text: 'text-cyan-600',    border: 'border-cyan-200'   },
  { bg: 'bg-indigo-100', text: 'text-indigo-600',  border: 'border-indigo-200' },
  { bg: 'bg-pink-100',   text: 'text-pink-600',    border: 'border-pink-200'   },
];

type FilterStatus = 'all' | 'active' | 'inactive';

export default function CategoriesPage() {
  const { currentUser } = useAuth();
  const { categories, dataLoading, doCreateCategory, doUpdateCategory, doDeleteCategory } = useAppData();

  const [search,           setSearch]           = useState('');
  const [filterStatus,     setFilterStatus]     = useState<FilterStatus>('all');
  const [drawerOpen,       setDrawerOpen]       = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selected,         setSelected]         = useState<Category | null>(null);
  const [form,             setForm]             = useState({ code: '', name: '', isActive: true });
  const [formErrors,       setFormErrors]       = useState<Record<string, string>>({});
  const [submitting,       setSubmitting]       = useState(false);

  const canEdit = currentUser?.role === 'Admin' || currentUser?.role === 'Manager';

  // ── Derived counts ────────────────────────────────────────────────────────
  const activeCount   = categories.filter((c) => c.isActive).length;
  const inactiveCount = categories.filter((c) => !c.isActive).length;

  // ── Filter ────────────────────────────────────────────────────────────────
  const filtered = categories.filter((c) => {
    const s = search.toLowerCase();
    const matchSearch =
      !search ||
      c.name.toLowerCase().includes(s) ||
      c.code.toLowerCase().includes(s);
    const matchStatus =
      filterStatus === 'all' ||
      (filterStatus === 'active'   &&  c.isActive) ||
      (filterStatus === 'inactive' && !c.isActive);
    return matchSearch && matchStatus;
  });

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.code.trim()) errors.code = 'Category code is required';
    if (!form.name.trim()) errors.name = 'Category name is required';
    return errors;
  };

  // ── Open drawers ──────────────────────────────────────────────────────────
  const openCreate = () => {
    setSelected(null);
    setForm({ code: '', name: '', isActive: true });
    setFormErrors({});
    setDrawerOpen(true);
  };

  const openEdit = (cat: Category) => {
    setSelected(cat);
    setForm({ code: cat.code, name: cat.name, isActive: cat.isActive });
    setFormErrors({});
    setDrawerOpen(true);
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    const errors = validate();
    if (Object.keys(errors).length) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      if (selected) {
        await doUpdateCategory(selected.id, { code: form.code, name: form.name, isActive: form.isActive });
        toast.success('Category updated');
      } else {
        await doCreateCategory({ code: form.code, name: form.name });
        toast.success('Category created');
      }
      setDrawerOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Quick toggle ──────────────────────────────────────────────────────────
  const handleToggleActive = async (cat: Category) => {
    try {
      await doUpdateCategory(cat.id, { code: cat.code, name: cat.name, isActive: !cat.isActive });
      toast.success(`Category ${!cat.isActive ? 'activated' : 'deactivated'}`);
    } catch (err: any) {
      toast.error(err.message || 'Toggle failed');
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await doDeleteCategory(selected.id);
      setDeleteDialogOpen(false);
      setSelected(null);
      toast.success('Category deleted');
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <Tag size={20} className="text-blue-600" /> Categories
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage expense categories</p>
        </div>
        {canEdit && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <Plus size={15} /> Add Category
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <Package size={18} className="text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{categories.length}</p>
            <p className="text-xs text-slate-500">Total Categories</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-700">{activeCount}</p>
            <p className="text-xs text-slate-500">Active</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
            <XCircle size={18} className="text-slate-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-600">{inactiveCount}</p>
            <p className="text-xs text-slate-500">Inactive</p>
          </div>
        </div>
      </div>

      {/* Toolbar: search + filter tabs */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-[220px] max-w-sm">
          <Search size={14} className="text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories…"
            className="text-sm flex-1 outline-none text-slate-700 placeholder-slate-400 bg-transparent"
          />
          {search && (
            <button onClick={() => setSearch('')}>
              <X size={13} className="text-slate-400 hover:text-slate-600" />
            </button>
          )}
        </div>

        {/* Status filter tabs */}
        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1 gap-0.5">
          {(['all', 'active', 'inactive'] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${
                filterStatus === s
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {dataLoading ? (
        <div className="text-center py-20">
          <Loader2 size={32} className="mx-auto mb-3 text-blue-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading categories…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <Tag size={36} className="mx-auto mb-3 text-slate-200" />
          <p className="font-medium">No categories found</p>
          <p className="text-sm mt-1 text-slate-400">
            {search || filterStatus !== 'all'
              ? 'Try adjusting your search or filters.'
              : 'Create your first category to get started.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((cat, i) => {
            const colors = ICON_COLORS[i % ICON_COLORS.length];
            return (
              <div
                key={cat.id}
                className={`bg-white border rounded-xl p-5 hover:shadow-md transition-all group hover:border-slate-300 ${
                  cat.isActive ? 'border-slate-200' : 'border-slate-100 opacity-70'
                }`}
              >
                {/* Top row */}
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${colors.bg} ${colors.border}`}>
                    <Tag size={18} className={colors.text} />
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleToggleActive(cat)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                        title={cat.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {cat.isActive
                          ? <ToggleRight size={14} className="text-emerald-500" />
                          : <ToggleLeft  size={14} className="text-slate-400" />}
                      </button>
                      <button
                        onClick={() => openEdit(cat)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
                        title="Edit"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => { setSelected(cat); setDeleteDialogOpen(true); }}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Name */}
                <p className="font-semibold text-slate-800 text-sm leading-snug">{cat.name}</p>

                {/* Footer */}
                <div className="flex items-center justify-between mt-3">
                  <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-md ${colors.bg} ${colors.text}`}>
                    {cat.code}
                  </span>
                  <span className={`text-xs font-medium flex items-center gap-1 ${
                    cat.isActive ? 'text-emerald-600' : 'text-slate-400'
                  }`}>
                    {cat.isActive
                      ? <><CheckCircle2 size={11} /> Active</>
                      : <><XCircle      size={11} /> Inactive</>
                    }
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-800">{selected ? 'Edit Category' : 'New Category'}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selected ? `Editing ${selected.code}` : 'Create a new expense category'}
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 flex-1 overflow-y-auto">
              {/* Code */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Category Code <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. CAT2601"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono outline-none transition-all ${
                    formErrors.code
                      ? 'border-red-300 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'
                  }`}
                />
                {formErrors.code && <p className="text-red-500 text-xs mt-1">{formErrors.code}</p>}
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Cloud Infrastructure"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${
                    formErrors.name
                      ? 'border-red-300 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'
                  }`}
                />
                {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
              </div>

              {/* Status toggle (edit only) */}
              {selected && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-medium w-full transition-all ${
                      form.isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {form.isActive
                      ? <><ToggleRight size={18} className="text-emerald-500" /> Active — click to deactivate</>
                      : <><ToggleLeft  size={18} className="text-slate-400"  /> Inactive — click to activate</>
                    }
                  </button>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex gap-3">
              <button
                onClick={() => setDrawerOpen(false)}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
              >
                {submitting
                  ? <><Loader2 size={14} className="animate-spin" /> Saving…</>
                  : selected ? 'Save Changes' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {deleteDialogOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setDeleteDialogOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={20} className="text-red-600" />
            </div>
            <h3 className="text-center font-semibold text-slate-800 mb-1">Delete Category?</h3>
            <p className="text-center text-sm text-slate-500 mb-6">
              Delete <strong className="text-slate-700">"{selected.name}"</strong> ({selected.code})? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteDialogOpen(false)}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : null} Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}