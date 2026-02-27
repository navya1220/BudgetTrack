import React, { useState } from 'react';
import { Plus, Search, Eye, Trash2, X, Users, Shield, Briefcase, User, Loader2 } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import type { User as AppUser } from '../types';
import { StatusBadge } from '../components/shared/StatusBadge';
import { toast } from 'sonner';

const ROLES = ['Admin', 'Manager', 'Employee'];

const ROLE_ICONS: Record<string, React.ReactNode> = {
  Admin:    <Shield   size={14} className="text-blue-600" />,
  Manager:  <Briefcase size={14} className="text-purple-600" />,
  Employee: <User     size={14} className="text-emerald-600" />,
};
const ROLE_COLORS: Record<string, string> = {
  Admin:    'bg-blue-100 text-blue-700',
  Manager:  'bg-purple-100 text-purple-700',
  Employee: 'bg-emerald-100 text-emerald-700',
};
const ROLE_AVATAR_BG: Record<string, string> = {
  Admin:    'from-blue-500 to-blue-700',
  Manager:  'from-purple-500 to-purple-700',
  Employee: 'from-emerald-500 to-emerald-700',
};

export default function UsersPage() {
  const { currentUser } = useAuth();
  const { users, departments, dataLoading, doCreateUser, doDeleteUser } = useAppData();

  const [search,          setSearch]          = useState('');
  const [roleFilter,      setRoleFilter]      = useState('');
  const [deptFilter,      setDeptFilter]      = useState('');
  const [drawerOpen,      setDrawerOpen]      = useState(false);
  const [viewDrawerOpen,  setViewDrawerOpen]  = useState(false);
  const [deleteDialogOpen,setDeleteDialogOpen]= useState(false);
  const [selected,        setSelected]        = useState<AppUser | null>(null);
  const [submitting,      setSubmitting]      = useState(false);

  const [form, setForm] = useState({
    employeeId: '', name: '', email: '', password: '',
    role: 'Employee', department: '', managerEmployeeId: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const managers   = users.filter((u) => u.role === 'Manager');
  const uniqueDepts= [...new Set(users.map((u) => u.department))].sort();
  const deptOptions= departments.length ? departments.map((d) => d.departmentName) : uniqueDepts;

  const filtered = users.filter((u) => {
    const s = search.toLowerCase();
    return (
      (!search || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || u.employeeId.toLowerCase().includes(s)) &&
      (!roleFilter || u.role === roleFilter) &&
      (!deptFilter || u.department === deptFilter)
    );
  });

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.employeeId.trim()) errors.employeeId = 'Employee ID required';
    if (!form.name.trim())       errors.name       = 'Name required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errors.email = 'Valid email required';
    if (!form.password || form.password.length < 8)
      errors.password = 'Password must be at least 8 characters';
    if (!form.department) errors.department = 'Department required';
    if (form.role === 'Employee' && !form.managerEmployeeId)
      errors.managerEmployeeId = 'Manager is required for employees';
    return errors;
  };

  const handleCreate = async () => {
    const errors = validate();
    if (Object.keys(errors).length) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await doCreateUser({
        employeeId:        form.employeeId,
        name:              form.name,
        email:             form.email,
        password:          form.password,
        role:              form.role,
        departmentName:    form.department,
        managerEmployeeId: form.role === 'Employee' ? form.managerEmployeeId : undefined,
      });
      setDrawerOpen(false);
      toast.success(`User created successfully`);
    } catch (err: any) {
      toast.error(err.message || 'User creation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      await doDeleteUser(selected.employeeId);
      setDeleteDialogOpen(false);
      setSelected(null);
      toast.success('User deleted');
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  const openCreate = () => {
    setForm({ employeeId: '', name: '', email: '', password: '', role: 'Employee', department: '', managerEmployeeId: '' });
    setFormErrors({});
    setDrawerOpen(true);
  };

  const STAT_COUNTS = ROLES.map((r) => ({ role: r, count: users.filter((u) => u.role === r).length }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <Users size={20} className="text-blue-600" /> User Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {dataLoading ? 'Loading…' : `${filtered.length} of ${users.length} users`}
          </p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
          <Plus size={15} /> Add User
        </button>
      </div>

      {/* Role Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {STAT_COUNTS.map(({ role, count }) => (
          <div key={role} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${role === 'Admin' ? 'bg-blue-100' : role === 'Manager' ? 'bg-purple-100' : 'bg-emerald-100'}`}>
              {ROLE_ICONS[role]}
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{count}</p>
              <p className="text-xs text-slate-500">{role}s</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 min-w-52">
          <Search size={14} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, employee ID…"
            className="text-sm flex-1 outline-none text-slate-700 placeholder-slate-400 bg-transparent" />
          {search && <button onClick={() => setSearch('')}><X size={13} className="text-slate-400" /></button>}
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Roles</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="">All Departments</option>
          {uniqueDepts.map((d) => <option key={d}>{d}</option>)}
        </select>
        {(search || roleFilter || deptFilter) && (
          <button onClick={() => { setSearch(''); setRoleFilter(''); setDeptFilter(''); }}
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
                {['User', 'Employee ID', 'Role', 'Department', 'Manager', 'Status', 'Joined', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataLoading ? (
                <tr><td colSpan={8} className="px-4 py-16 text-center">
                  <Loader2 size={28} className="mx-auto mb-2 text-blue-400 animate-spin" />
                  <p className="text-slate-400 text-sm">Loading users…</p>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-16 text-center">
                  <Users size={32} className="mx-auto mb-3 text-slate-200" />
                  <p className="text-slate-500 text-sm font-medium">No users found</p>
                </td></tr>
              ) : filtered.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${ROLE_AVATAR_BG[user.role]} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                        <span className="text-white text-xs font-bold">
                          {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{user.name}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-slate-600">{user.employeeId}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_COLORS[user.role]}`}>
                      {ROLE_ICONS[user.role]} {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{user.department}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">{user.managerName || <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3"><StatusBadge status={user.status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => { setSelected(user); setViewDrawerOpen(true); }}
                        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-blue-50 text-blue-600 transition-colors" title="View">
                        <Eye size={13} />
                      </button>
                      {user.id !== currentUser?.id && (
                        <button onClick={() => { setSelected(user); setDeleteDialogOpen(true); }}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-red-400 transition-colors" title="Delete">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="font-semibold text-slate-800">Create User Account</h2>
                <p className="text-xs text-slate-500 mt-0.5">Invite a new team member</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4 flex-1">
              {([
                { key: 'employeeId', label: 'Employee ID',   placeholder: 'e.g. EMP2610' },
                { key: 'name',       label: 'Full Name',     placeholder: 'John Doe' },
                { key: 'email',      label: 'Email Address', placeholder: 'john.doe@company.com' },
              ] as const).map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{label} <span className="text-red-500">*</span></label>
                  <input value={(form as any)[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${formErrors[key] ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'}`} />
                  {formErrors[key] && <p className="text-red-500 text-xs mt-1">{formErrors[key]}</p>}
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password <span className="text-red-500">*</span></label>
                <input type="password" value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Min. 8 characters"
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none transition-all ${formErrors.password ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100 focus:border-blue-400'}`} />
                {formErrors.password && <p className="text-red-500 text-xs mt-1">{formErrors.password}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Role <span className="text-red-500">*</span></label>
                <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value, managerEmployeeId: '' }))}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100">
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Department <span className="text-red-500">*</span></label>
                <select value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.department ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`}>
                  <option value="">Select department</option>
                  {deptOptions.map((d) => <option key={d}>{d}</option>)}
                </select>
                {formErrors.department && <p className="text-red-500 text-xs mt-1">{formErrors.department}</p>}
              </div>
              {form.role === 'Employee' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Manager <span className="text-red-500">*</span></label>
                  <select value={form.managerEmployeeId} onChange={(e) => setForm((f) => ({ ...f, managerEmployeeId: e.target.value }))}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm outline-none ${formErrors.managerEmployeeId ? 'border-red-300' : 'border-slate-200 focus:ring-2 focus:ring-blue-100'}`}>
                    <option value="">Select manager</option>
                    {managers.map((m) => <option key={m.employeeId} value={m.employeeId}>{m.name} ({m.employeeId})</option>)}
                  </select>
                  {formErrors.managerEmployeeId && <p className="text-red-500 text-xs mt-1">{formErrors.managerEmployeeId}</p>}
                </div>
              )}
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                <p className="text-xs text-blue-700">The user will be able to log in with the provided email and password.</p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 flex gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setDrawerOpen(false)} className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={handleCreate} disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                {submitting ? <><Loader2 size={14} className="animate-spin" /> Creating…</> : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View User Drawer */}
      {viewDrawerOpen && selected && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setViewDrawerOpen(false)} />
          <div className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="font-semibold text-slate-800">User Profile</h2>
              <button onClick={() => setViewDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="p-6">
              <div className="text-center mb-6">
                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${ROLE_AVATAR_BG[selected.role]} flex items-center justify-center mx-auto mb-3 shadow-lg`}>
                  <span className="text-white text-2xl font-black">
                    {selected.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </span>
                </div>
                <h3 className="font-bold text-slate-800">{selected.name}</h3>
                <p className="text-sm text-slate-500">{selected.email}</p>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${ROLE_COLORS[selected.role]}`}>
                    {ROLE_ICONS[selected.role]} {selected.role}
                  </span>
                  <StatusBadge status={selected.status} />
                </div>
              </div>
              <div className="space-y-0">
                {[
                  { label: 'Employee ID',  value: selected.employeeId },
                  { label: 'Department',   value: selected.department },
                  { label: 'Manager',      value: selected.managerName || 'Not assigned' },
                  { label: 'Joined',       value: new Date(selected.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <span className="text-sm text-slate-500">{label}</span>
                    <span className="text-sm font-medium text-slate-800">{value}</span>
                  </div>
                ))}
              </div>
              {selected.role === 'Manager' && (() => {
                const reports = users.filter((u) => u.managerId === selected.id);
                return reports.length > 0 ? (
                  <div className="mt-5 bg-purple-50 border border-purple-100 rounded-xl p-4">
                    <p className="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">Direct Reports ({reports.length})</p>
                    <div className="space-y-2">
                      {reports.map((emp) => (
                        <div key={emp.id} className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-xs font-bold">{emp.name.charAt(0)}</span>
                          </div>
                          <span className="text-xs text-purple-800 font-medium">{emp.name}</span>
                          <span className="text-xs text-purple-400 ml-auto">{emp.department}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
            {selected.id !== currentUser?.id && (
              <div className="px-6 py-4 border-t border-slate-200">
                <button onClick={() => { setViewDrawerOpen(false); setDeleteDialogOpen(true); }}
                  className="w-full px-4 py-2 border border-red-200 rounded-lg text-sm text-red-600 hover:bg-red-50">
                  Delete User
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {deleteDialogOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteDialogOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={20} className="text-red-600" />
            </div>
            <h3 className="text-center font-semibold text-slate-800">Delete User?</h3>
            <p className="text-center text-sm text-slate-500 my-3">
              Remove <strong className="text-slate-700">{selected.name}</strong> ({selected.employeeId}) from the system?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteDialogOpen(false)} disabled={submitting}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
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
