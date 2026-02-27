import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  Wallet, Receipt, Clock, TrendingUp, TrendingDown, AlertCircle,
  ArrowUpRight, CheckCircle, Coins, Activity,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { StatusBadge } from '../components/shared/StatusBadge';

function StatCard({
  icon, title, value, sub, trend, color,
}: {
  icon: React.ReactNode; title: string; value: string; sub: string;
  trend?: 'up' | 'down'; color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4 hover:shadow-sm transition-shadow">
      <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center flex-shrink-0 shadow-sm`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="text-2xl font-black text-slate-800 mt-0.5 leading-none">{value}</p>
      </div>
    </div>
  );
}

const fmt = (n: number) =>
  n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(0)}K` : `${n}`;

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-lg text-xs">
        <p className="font-semibold text-slate-700 mb-1">{label}</p>
        {payload.map((p: any) => (
          <p key={p.dataKey} style={{ color: p.color }}>
            {p.name}: {(p.value / 1000).toFixed(0)}K
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const { budgets, expenses, notifications, unreadCount } = useAppData();
  const navigate = useNavigate();
  const role = currentUser?.role;

  const activeBudgets = budgets.filter((b) => b.status === 'Active');
  const pendingExpenses = expenses.filter((e) => e.status === 'Pending');
  const approvedExpenses = expenses.filter((e) => e.status === 'Approved');
  const totalAllocated = budgets.reduce((s, b) => s + b.amountAllocated, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.amountSpent, 0);
  const utilPct = totalAllocated > 0 ? ((totalSpent / totalAllocated) * 100).toFixed(1) : '0';

  const recentExpenses = [...expenses]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 6);

  const recentBudgets = [...budgets]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Employee-specific data
  const myExpenses = expenses.filter((e) => e.submittedBy === currentUser?.id);
  const myPending = myExpenses.filter((e) => e.status === 'Pending');
  const myApproved = myExpenses.filter((e) => e.status === 'Approved');
  const myRejected = myExpenses.filter((e) => e.status === 'Rejected');

  // ── Derived chart data from real API data ────────────────────────────────
  // Monthly spending chart: group expenses by month of submission
  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; budgeted: number; actual: number }> = {};
    expenses.forEach((e) => {
      const d = new Date(e.submittedAt);
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (!map[key]) map[key] = { month: key, budgeted: 0, actual: 0 };
      if (e.status === 'Approved') map[key].actual += e.amount;
      map[key].budgeted += e.amount;
    });
    return Object.values(map)
      .sort((a, b) => {
        const da = new Date(a.month); const db = new Date(b.month);
        return isNaN(da.getTime()) ? 0 : da.getTime() - db.getTime();
      })
      .slice(-8);
  }, [expenses]);

  // Category expense pie chart: group all expenses by category
  const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#f97316'];
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      if (!e.categoryName) return;
      map[e.categoryName] = (map[e.categoryName] || 0) + e.amount;
    });
    return Object.entries(map)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 7)
      .map(([name, value], i) => ({ name, value, color: CHART_COLORS[i % CHART_COLORS.length] }));
  }, [expenses]);

  const greetingTime = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Admin / Manager Stats */}
      {(role === 'Admin' || role === 'Manager') && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Wallet size={19} className="text-white" />}
            title="Active Budgets"
            value={String(activeBudgets.length)}
            sub=""
            trend="up"
            color="bg-blue-600"
          />
          <StatCard
            icon={<Coins size={19} className="text-white" />}
            title="Total Allocated"
            value={fmt(totalAllocated)}
            sub="Across all budgets"
            color="bg-indigo-600"
          />
          <StatCard
            icon={<TrendingUp size={19} className="text-white" />}
            title="Total Spent"
            value={fmt(totalSpent)}
            sub={`${utilPct}% utilization`}
            trend="up"
            color="bg-emerald-600"
          />
          <StatCard
            icon={<Receipt size={19} className="text-white" />}
            title="Total Expenses"
            value={String(expenses.length)}
            sub="All submitted expenses"
            color="bg-amber-500"
          />
        </div>
      )}

      {/* Employee Stats */}
      {role === 'Employee' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Receipt size={19} className="text-white" />}
            title="My Expenses"
            value={String(myExpenses.length)}
            sub="Total submitted"
            color="bg-blue-600"
          />
          <StatCard
            icon={<Clock size={19} className="text-white" />}
            title="Pending"
            value={String(myPending.length)}
            sub="Awaiting approval"
            color="bg-amber-500"
          />
          <StatCard
            icon={<CheckCircle size={19} className="text-white" />}
            title="Approved"
            value={String(myApproved.length)}
            sub="This period"
            trend="up"
            color="bg-emerald-600"
          />
          <StatCard
            icon={<Coins size={19} className="text-white" />}
            title="Total Claimed"
            value={fmt(myExpenses.reduce((s, e) => s + e.amount, 0))}
            sub="All time"
            color="bg-indigo-600"
          />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Bar/Line Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-800">Budget vs Actual Spend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Monthly comparison – FY 2025</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-blue-500 inline-block" /> Budgeted
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-1.5 rounded-full bg-emerald-400 inline-block" /> Actual
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyData} barGap={2} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="budgeted" name="Budgeted" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-0.5">Expense by Category</h3>
          <p className="text-xs text-slate-400 mb-3">Distribution breakdown</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => [`${(v / 1000).toFixed(1)}K`, '']} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {categoryData.slice(0, 4).map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-xs text-slate-600 truncate max-w-[120px]">{item.name}</span>
                </div>
                <span className="text-xs font-semibold text-slate-700">{(item.value / 1000).toFixed(1)}K</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Expenses */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Recent Expenses</h3>
            <button
              onClick={() => navigate('/expenses')}
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              View all <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {recentExpenses.map((expense) => (
              <div key={expense.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50/50 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <Receipt size={15} className="text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{expense.description}</p>
                  <p className="text-xs text-slate-400">{expense.submittedByName} · {expense.categoryName}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-slate-800">{expense.amount.toLocaleString()}</p>
                  <StatusBadge status={expense.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Budget Overview */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Budget Overview</h3>
            <button
              onClick={() => navigate('/budgets')}
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              View all <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {recentBudgets.map((budget) => {
              const util = budget.amountAllocated > 0 ? (budget.amountSpent / budget.amountAllocated) * 100 : 0;
              const barColor = util > 90 ? 'bg-red-500' : util > 70 ? 'bg-amber-500' : 'bg-blue-500';
              const textColor = util > 90 ? 'text-red-600' : util > 70 ? 'text-amber-600' : 'text-slate-500';
              return (
                <div key={budget.id} className="px-5 py-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{budget.title}</p>
                      <p className="text-xs text-slate-400">{budget.department}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <StatusBadge status={budget.status} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all`}
                        style={{ width: `${Math.min(util, 100)}%` }}
                      />
                    </div>
                    <span className={`text-xs font-semibold ${textColor} w-9 text-right flex-shrink-0`}>
                      {util.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Admin Insights */}
      {role === 'Admin' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle size={18} className="text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-blue-800">Pending Reviews</p>
              <p className="text-xs text-blue-600 mt-0.5">
                {pendingExpenses.length} expenses awaiting manager approval
              </p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl p-4 flex items-start gap-3">
            <CheckCircle size={18} className="text-emerald-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-800">Approved This Period</p>
              <p className="text-xs text-emerald-600 mt-0.5">
                {approvedExpenses.length} expenses totaling {approvedExpenses.reduce((s, e) => s + e.amount, 0).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 rounded-xl p-4 flex items-start gap-3">
            <Activity size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">Budget Utilization</p>
              <p className="text-xs text-amber-600 mt-0.5">
                {utilPct}% of total allocation used across all departments
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Employee – My Recent Activity */}
      {role === 'Employee' && (
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">My Recent Activity</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {myExpenses.slice(0, 5).map((expense) => (
              <div key={expense.id} className="px-5 py-3 flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  expense.status === 'Approved' ? 'bg-emerald-100' :
                  expense.status === 'Rejected' ? 'bg-red-100' :
                  expense.status === 'Pending' ? 'bg-blue-100' : 'bg-slate-100'
                }`}>
                  <Receipt size={15} className={
                    expense.status === 'Approved' ? 'text-emerald-600' :
                    expense.status === 'Rejected' ? 'text-red-600' :
                    expense.status === 'Pending' ? 'text-blue-600' : 'text-slate-400'
                  } />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{expense.description}</p>
                  <p className="text-xs text-slate-400">{expense.merchantName} · {expense.expenseDate}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-slate-800">{expense.amount.toLocaleString()}</p>
                  <StatusBadge status={expense.status} />
                </div>
              </div>
            ))}
            {myExpenses.length === 0 && (
              <div className="px-5 py-12 text-center">
                <Receipt size={28} className="mx-auto mb-2 text-slate-200" />
                <p className="text-sm text-slate-500">No expenses yet</p>
                <p className="text-xs text-slate-400 mt-0.5">Click "Submit Expense" to get started</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}