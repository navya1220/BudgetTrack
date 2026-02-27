import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  BarChart3, Download, Calendar, Building2, FileText,
  TrendingUp, Loader2, AlertCircle, RefreshCw, CheckCircle, Clock, XCircle,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { apiGetPeriodReport, apiGetDepartmentReport, apiGetBudgetReport } from '../services/apiService';
import { toast } from 'sonner';

type TabKey = 'period' | 'department' | 'budget';

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'period',     label: 'Period Report',     icon: <Calendar size={14} /> },
  { key: 'department', label: 'Department Report', icon: <Building2 size={14} /> },
  { key: 'budget',     label: 'Budget Report',     icon: <FileText size={14} /> },
];

const CHART_COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#06b6d4', '#f97316', '#84cc16'];
const fmt = (n: number) =>
  n >= 1_000_000 ? `Rs.${(n / 1_000_000).toFixed(2)}M`
  : n >= 1_000 ? `Rs.${(n / 1_000).toFixed(1)}K`
  : `Rs.${n.toLocaleString()}`;

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-lg text-xs">
        <p className="font-semibold text-slate-700 mb-1">{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} style={{ color: p.color }}>
            {p.name}: {fmt(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Period Report ────────────────────────────────────────────────────────────

function PeriodReport() {
  const today = new Date();
  const firstOfYear = `${today.getFullYear()}-01-01`;
  const todayStr = today.toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(firstOfYear);
  const [endDate,   setEndDate]   = useState(todayStr);
  const [data,      setData]      = useState<any | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  const generate = useCallback(async () => {
    if (!startDate || !endDate) { setError('Please select both dates.'); return; }
    if (startDate > endDate) { setError('Start date must be before end date.'); return; }
    setError('');
    setLoading(true);
    try {
      const res = await apiGetPeriodReport(`${startDate}T00:00:00`, `${endDate}T23:59:59`);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to generate report');
      toast.error(err.message || 'Failed to generate period report');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  // Auto-generate on first load
  useEffect(() => { generate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExport = () => {
    if (!data?.budgets?.length) { toast.error('No data to export'); return; }
    const csv = [
      ['Budget Code', 'Budget Title', 'Allocated', 'Spent', 'Remaining', 'Utilization %'],
      ...data.budgets.map((b: any) => [b.budgetCode, b.budgetTitle, b.allocatedAmount, b.amountSpent, b.amountRemaining, b.utilizationPercentage?.toFixed(2)]),
    ].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `period-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported successfully');
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
        </div>
        <button onClick={generate} disabled={loading}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Generate
        </button>
        {data && (
          <button onClick={handleExport}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors ml-auto">
            <Download size={14} /> Export CSV
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-600 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" /> {error}
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Loader2 size={36} className="mx-auto mb-3 text-blue-400 animate-spin" />
          <p className="text-slate-500 text-sm">Generating period report…</p>
        </div>
      )}

      {!loading && data && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Budgets',  value: String(data.totalBudgetCount ?? 0),               color: 'bg-blue-50 border-blue-100 text-blue-700' },
              { label: 'Total Allocated', value: fmt(data.totalBudgetAmount ?? 0),                 color: 'bg-indigo-50 border-indigo-100 text-indigo-700' },
              { label: 'Total Spent',    value: fmt(data.totalBudgetAmountSpent ?? 0),             color: 'bg-emerald-50 border-emerald-100 text-emerald-700' },
              { label: 'Utilization',    value: `${Number(data.utilizationPercentage ?? 0).toFixed(1)}%`, color: data.utilizationPercentage > 90 ? 'bg-red-50 border-red-100 text-red-700' : 'bg-amber-50 border-amber-100 text-amber-700' },
            ].map(({ label, value, color }) => (
              <div key={label} className={`border rounded-xl p-4 ${color.split(' ').slice(0, 2).join(' ')}`}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`text-2xl font-black mt-0.5 ${color.split(' ').slice(2).join(' ')}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Bar Chart */}
          {data.budgets?.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-semibold text-slate-800 mb-4">Budget Allocation vs Spend</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.budgets} layout="vertical" barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="budgetCode" tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false} tickLine={false} width={70} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="allocatedAmount" name="Allocated" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="amountSpent"     name="Spent"     fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Table */}
          {data.budgets?.length > 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800">Budget Breakdown</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {startDate} → {endDate} · {data.budgets.length} budgets
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50">
                      {['Code', 'Title', 'Allocated', 'Spent', 'Remaining', 'Utilization'].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.budgets.map((b: any) => {
                      const pct = Number(b.utilizationPercentage ?? 0);
                      const textColor = pct > 90 ? 'text-red-600' : pct > 70 ? 'text-amber-600' : 'text-emerald-600';
                      const barColor  = pct > 90 ? 'bg-red-500'   : pct > 70 ? 'bg-amber-500'   : 'bg-blue-500';
                      return (
                        <tr key={b.budgetCode} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-3 text-xs font-mono text-blue-700 font-semibold">{b.budgetCode}</td>
                          <td className="px-4 py-3 text-sm text-slate-800 font-medium">{b.budgetTitle}</td>
                          <td className="px-4 py-3 text-sm text-slate-700">{fmt(b.allocatedAmount)}</td>
                          <td className="px-4 py-3 text-sm text-slate-700">{fmt(b.amountSpent)}</td>
                          <td className="px-4 py-3 text-sm text-slate-700">{fmt(b.amountRemaining)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.min(pct, 100)}%` }} />
                              </div>
                              <span className={`text-xs font-semibold ${textColor}`}>{pct.toFixed(1)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
              <Calendar size={36} className="mx-auto mb-3 text-slate-200" />
              <p className="text-slate-500 font-medium">No budgets found for this period</p>
              <p className="text-slate-400 text-sm mt-1">Try adjusting the date range</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Department Report ────────────────────────────────────────────────────────

function DepartmentReport() {
  const [data,    setData]    = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [filter,  setFilter]  = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiGetDepartmentReport();
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load department report');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const depts: any[] = data?.departments ?? [];
  const filtered = filter ? depts.filter((d) => d.departmentName === filter) : depts;
  const deptNames = depts.map((d) => d.departmentName);

  const handleExport = () => {
    if (!filtered.length) { toast.error('No data to export'); return; }
    const csv = [
      ['Department', 'Allocated', 'Spent', 'Remaining', 'Utilization %', 'Budget Count', 'Expense Count'],
      ...filtered.map((d) => [d.departmentName, d.amountAllocated, d.amountSpent, d.amountRemaining, Number(d.utilizationPercentage).toFixed(2), d.budgetcount, d.expensecount]),
    ].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `department-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported successfully');
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-end gap-4 flex-wrap">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Filter by Department</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 min-w-48">
            <option value="">All Departments</option>
            {deptNames.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <button onClick={load} disabled={loading}
          className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
        {data && (
          <button onClick={handleExport}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors ml-auto">
            <Download size={14} /> Export CSV
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-600 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" /> {error}
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Loader2 size={36} className="mx-auto mb-3 text-blue-400 animate-spin" />
          <p className="text-slate-500 text-sm">Loading department report…</p>
        </div>
      )}

      {!loading && data && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Departments',       value: String(data.totalDepartmentcount ?? 0),                      color: 'bg-blue-50 border-blue-100 text-blue-700' },
              { label: 'Total Allocated',   value: fmt(data.totalbudgetAmount ?? 0),                            color: 'bg-indigo-50 border-indigo-100 text-indigo-700' },
              { label: 'Total Spent',       value: fmt(data.totalbudgetAmountUsed ?? 0),                        color: 'bg-emerald-50 border-emerald-100 text-emerald-700' },
              { label: 'Overall Util.',     value: `${Number(data.totalbudgetUtilizationPercentage ?? 0).toFixed(2)}%`, color: 'bg-amber-50 border-amber-100 text-amber-700' },
            ].map(({ label, value, color }) => (
              <div key={label} className={`border rounded-xl p-4 ${color.split(' ').slice(0, 2).join(' ')}`}>
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`text-2xl font-black mt-0.5 ${color.split(' ').slice(2).join(' ')}`}>{value}</p>
              </div>
            ))}
          </div>

          {filtered.length > 0 ? (
            <>
              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <h3 className="font-semibold text-slate-800 mb-4">Budget vs Spend by Department</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={filtered} layout="vertical" barGap={3}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false}
                        tickFormatter={(v) => `Rs.${(v / 1000).toFixed(0)}K`} />
                      <YAxis type="category" dataKey="departmentName" tick={{ fontSize: 10, fill: '#64748b' }}
                        axisLine={false} tickLine={false} width={120} />
                      <Tooltip formatter={(v: number) => [fmt(v), '']} />
                      <Bar dataKey="amountAllocated" name="Allocated" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="amountSpent"     name="Spent"     fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <h3 className="font-semibold text-slate-800 mb-4">Spend Distribution</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={filtered} dataKey="amountSpent" nameKey="departmentName"
                        cx="50%" cy="50%" outerRadius={85}
                        label={({ departmentName, percent }) =>
                          `${departmentName.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}>
                        {filtered.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => [fmt(v), 'Spent']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100">
                  <h3 className="font-semibold text-slate-800">Department Summary</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50">
                        {['Department', 'Allocated', 'Spent', 'Remaining', 'Utilization', 'Budgets', 'Expenses'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered.map((dept, idx) => {
                        const pct = Number(dept.utilizationPercentage ?? 0);
                        const barColor  = pct > 90 ? 'bg-red-500'   : pct > 70 ? 'bg-amber-500'   : 'bg-blue-500';
                        const textColor = pct > 90 ? 'text-red-600' : pct > 70 ? 'text-amber-600' : 'text-slate-600';
                        return (
                          <tr key={dept.departmentName} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                                <span className="text-sm font-medium text-slate-800">{dept.departmentName}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-700">{fmt(dept.amountAllocated)}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{fmt(dept.amountSpent)}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{fmt(dept.amountRemaining)}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.min(pct, 100)}%` }} />
                                </div>
                                <span className={`text-xs font-semibold ${textColor}`}>{pct.toFixed(2)}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600">{dept.budgetcount}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{dept.expensecount}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
              <Building2 size={36} className="mx-auto mb-3 text-slate-200" />
              <p className="text-slate-500 font-medium">No department data found</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Budget Report ─────────────────────────────────────────────────────────────

function BudgetReportTab() {
  const { budgets } = useAppData();
  const [budgetCode, setBudgetCode] = useState('');
  const [data,       setData]       = useState<any | null>(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  const load = useCallback(async (code: string) => {
    if (!code) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const res = await apiGetBudgetReport(code);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load budget report');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelect = (code: string) => {
    setBudgetCode(code);
    load(code);
  };

  const expenseStatusData = data
    ? [
        { name: 'Pending',  value: data.PendingExpenseCount,  color: '#f59e0b' },
        { name: 'Approved', value: data.ApprovedExpenseCount, color: '#10b981' },
        { name: 'Rejected', value: data.RejectedExpenseCount, color: '#ef4444' },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-4 flex-wrap">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Budget Code</label>
          <select value={budgetCode} onChange={(e) => handleSelect(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 min-w-72">
            <option value="">Select a budget to analyze</option>
            {budgets.map((b) => (
              <option key={b.id} value={b.code}>{b.code} – {b.title}</option>
            ))}
          </select>
        </div>
        {budgetCode && (
          <button onClick={() => load(budgetCode)} disabled={loading}
            className="flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg text-sm font-medium transition-colors self-end">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-red-600 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" /> {error}
        </div>
      )}

      {!budgetCode && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <FileText size={40} className="mx-auto mb-3 text-slate-200" />
          <p className="text-slate-600 font-semibold">Select a budget to generate report</p>
          <p className="text-sm text-slate-400 mt-1">Choose a budget code from the dropdown above</p>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-16 text-center">
          <Loader2 size={36} className="mx-auto mb-3 text-blue-400 animate-spin" />
          <p className="text-slate-500 text-sm">Generating budget report…</p>
        </div>
      )}

      {!loading && data && (
        <>
          {/* Budget Header */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="font-mono text-blue-700 text-sm font-semibold">{data.budgetCode}</p>
                <h3 className="font-bold text-slate-800 mt-0.5">{data.budgetTitle}</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  {new Date(data.startDate).toLocaleDateString()} → {new Date(data.endDate).toLocaleDateString()}
                  {data.daysRemaining != null && (
                    <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full">
                      {data.daysRemaining} days remaining
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  data.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}>{data.status}</span>
                {data.isExpired && <span className="text-xs bg-red-50 text-red-600 px-2.5 py-1 rounded-full">Expired</span>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
                <p className="text-xs text-blue-600">Allocated</p>
                <p className="text-xl font-black text-blue-700 mt-1">{fmt(data.allocatedAmount)}</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                <p className="text-xs text-emerald-600">Spent</p>
                <p className="text-xl font-black text-emerald-700 mt-1">{fmt(data.amountSpent)}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                <p className="text-xs text-slate-500">Remaining</p>
                <p className="text-xl font-black text-slate-700 mt-1">{fmt(data.amountRemaining)}</p>
              </div>
            </div>

            {/* Utilization bar */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600">Budget Utilized</span>
                <span className={`font-bold ${
                  data.utilizationPercentage > 90 ? 'text-red-600' :
                  data.utilizationPercentage > 70 ? 'text-amber-600' : 'text-emerald-600'
                }`}>{Number(data.utilizationPercentage).toFixed(2)}%</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${
                  data.utilizationPercentage > 90 ? 'bg-red-500' :
                  data.utilizationPercentage > 70 ? 'bg-amber-500' : 'bg-blue-500'
                }`} style={{ width: `${Math.min(data.utilizationPercentage, 100)}%` }} />
              </div>
            </div>
          </div>

          {/* Expense Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Expenses',  value: data.totalExpenseCount,    icon: <FileText size={16} className="text-blue-600" />,    bg: 'bg-blue-50 border-blue-100' },
              { label: 'Pending',         value: data.PendingExpenseCount,  icon: <Clock size={16} className="text-amber-600" />,     bg: 'bg-amber-50 border-amber-100' },
              { label: 'Approved',        value: data.ApprovedExpenseCount, icon: <CheckCircle size={16} className="text-emerald-600" />, bg: 'bg-emerald-50 border-emerald-100' },
              { label: 'Rejected',        value: data.RejectedExpenseCount, icon: <XCircle size={16} className="text-red-600" />,     bg: 'bg-red-50 border-red-100' },
            ].map(({ label, value, icon, bg }) => (
              <div key={label} className={`border rounded-xl p-4 flex items-center gap-3 ${bg}`}>
                {icon}
                <div>
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-2xl font-black text-slate-800">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Expense status pie */}
            {expenseStatusData.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-semibold text-slate-800 mb-4">Expense Status Breakdown</h3>
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={expenseStatusData} cx="50%" cy="50%" innerRadius={45} outerRadius={75}
                        paddingAngle={2} dataKey="value">
                        {expenseStatusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => [v, 'Expenses']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 mt-2">
                  {expenseStatusData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs text-slate-600">{item.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-700">{item.value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500">Approval Rate</p>
                  <p className="text-lg font-black text-emerald-600">{Number(data.approvalRate).toFixed(1)}%</p>
                </div>
              </div>
            )}

            {/* Expense list */}
            {data.expenses?.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100">
                  <h3 className="font-semibold text-slate-800">Recent Expenses</h3>
                </div>
                <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
                  {data.expenses.map((e: any, i: number) => (
                    <div key={i} className="px-5 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{e.Title}</p>
                        <p className="text-xs text-slate-400">{e.category} · {e.submittedBy}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-slate-800">{fmt(e.amount)}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                          e.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                          e.status === 'Rejected' ? 'bg-red-50 text-red-600' :
                          'bg-amber-50 text-amber-700'
                        }`}>{e.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Full expenses table */}
          {data.expenses?.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800">All Expenses ({data.expenses.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50">
                      {['Title', 'Category', 'Amount', 'Submitted By', 'Date', 'Status'].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.expenses.map((e: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-slate-800 max-w-48 truncate">{e.Title}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{e.category}</span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-800">{fmt(e.amount)}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{e.submittedBy}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{new Date(e.submittedDate).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            e.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                            e.status === 'Rejected' ? 'bg-red-50 text-red-600' :
                            'bg-amber-50 text-amber-700'
                          }`}>{e.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('period');

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-slate-800 font-bold flex items-center gap-2">
            <BarChart3 size={20} className="text-blue-600" /> Reports & Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Comprehensive financial reporting powered by live data</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full font-medium">
          <TrendingUp size={12} /> Live Data
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-6 w-fit">
        {TABS.map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'period'     && <PeriodReport />}
      {activeTab === 'department' && <DepartmentReport />}
      {activeTab === 'budget'     && <BudgetReportTab />}
    </div>
  );
}
