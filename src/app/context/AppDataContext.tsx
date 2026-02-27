import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import type { Budget, Expense, Category, AppNotification, AuditLog, User } from '../types';
import { useAuth } from './AuthContext';
import {
  apiGetBudgets, apiGetAdminBudgets,
  apiCreateBudget, apiUpdateBudget, apiDeleteBudget,
  apiGetExpenses,
  apiCreateExpense, apiUpdateExpenseStatus,
  apiGetCategories, apiCreateCategory, apiUpdateCategory, apiDeleteCategory,
  apiGetDepartments, type Department,
  apiGetUsers, apiGetManagers, apiRegisterUser, apiDeleteUserByEmployeeId,
  apiGetNotifications, apiMarkNotificationRead, apiMarkAllNotificationsRead,
  apiGetAuditLogs,
} from '../services/apiService';

// ─── Context shape ──────────────────────────────────────────────────────────

interface AppDataContextType {
  // raw state (pages read from these)
  budgets:       Budget[];
  expenses:      Expense[];
  categories:    Category[];
  notifications: AppNotification[];
  auditLogs:     AuditLog[];
  users:         User[];
  departments:   Department[];
  dataLoading:   boolean;

  // setters kept for backward compat
  setBudgets:       React.Dispatch<React.SetStateAction<Budget[]>>;
  setExpenses:      React.Dispatch<React.SetStateAction<Expense[]>>;
  setCategories:    React.Dispatch<React.SetStateAction<Category[]>>;
  setNotifications: React.Dispatch<React.SetStateAction<AppNotification[]>>;
  setAuditLogs:     React.Dispatch<React.SetStateAction<AuditLog[]>>;
  setUsers:         React.Dispatch<React.SetStateAction<User[]>>;

  // derived
  unreadCount: number;

  // legacy no-op helpers (pages still call these)
  addAuditLog:    (e: Omit<AuditLog, 'id' | 'createdAt'>) => void;
  addNotification:(e: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>) => void;

  // notification actions
  markNotificationRead:    (id: string) => Promise<void>;
  markAllNotificationsRead:() => Promise<void>;

  // Budget CRUD
  doCreateBudget:(form: { code: string; title: string; departmentName: string; amountAllocated: number; startDate: string; endDate: string; notes?: string }) => Promise<boolean>;
  doUpdateBudget:(id: string, form: { code: string; title: string; departmentName: string; amountAllocated: number; startDate: string; endDate: string; statusNum: number; notes?: string }) => Promise<boolean>;
  doDeleteBudget:(id: string) => Promise<boolean>;

  // Category CRUD
  doCreateCategory:(form: { code: string; name: string }) => Promise<Category | null>;
  doUpdateCategory:(id: string, form: { code: string; name: string; isActive: boolean }) => Promise<boolean>;
  doDeleteCategory:(id: string) => Promise<boolean>;

  // Expense CRUD
  doCreateExpense:(form: { budgetId: string; categoryId: string; description: string; amount: number; merchantName: string; expenseDate: string }) => Promise<boolean>;
  doApproveExpense:(id: string, comments: string) => Promise<boolean>;
  doRejectExpense: (id: string, reason: string) => Promise<boolean>;

  // User CRUD
  doCreateUser:(form: { employeeId: string; name: string; email: string; password: string; role: string; departmentName: string; managerEmployeeId?: string }) => Promise<boolean>;
  doDeleteUser:(employeeId: string) => Promise<boolean>;

  // refresh helpers
  refreshBudgets:      () => Promise<void>;
  refreshExpenses:     () => Promise<void>;
  refreshNotifications:() => Promise<void>;
  refreshAuditLogs:    () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextType | null>(null);

// ─── Provider ──────────────────────────────────────────────────────────────

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, isAuthenticated } = useAuth();

  const [budgets,       setBudgets]       = useState<Budget[]>([]);
  const [expenses,      setExpenses]      = useState<Expense[]>([]);
  const [categories,    setCategories]    = useState<Category[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [auditLogs,     setAuditLogs]     = useState<AuditLog[]>([]);
  const [users,         setUsers]         = useState<User[]>([]);
  const [departments,   setDepartments]   = useState<Department[]>([]);
  const [dataLoading,   setDataLoading]   = useState(false);

  const budgetMapRef = useRef<Record<string, Budget>>({});

  // ── helpers ──────────────────────────────────────────────────────────────

  const buildBudgetMap = (bs: Budget[]) => {
    const m: Record<string, Budget> = {};
    bs.forEach((b) => { m[b.id] = b; });
    budgetMapRef.current = m;
  };

  const loadExpenses = useCallback(async (bs: Budget[]) => {
    if (!bs.length) return;
    const bMap = budgetMapRef.current;
    try {
      const results = await Promise.allSettled(
        bs.map((b) => apiGetExpenses(b.id, bMap))
      );
      const all: Expense[] = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled') all.push(...r.value);
      });
      all.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
      setExpenses(all);
    } catch {/* ignore */}
  }, []);

  // ── initial load ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isAuthenticated || !currentUser) {
      setBudgets([]);
      setExpenses([]);
      setCategories([]);
      setNotifications([]);
      setAuditLogs([]);
      setUsers([]);
      setDepartments([]);
      return;
    }

    const role = currentUser.role;

    const loadAll = async () => {
      setDataLoading(true);
      try {
        // Always load categories + departments
        const [cats, depts] = await Promise.allSettled([
          apiGetCategories(),
          apiGetDepartments(),
        ]);
        if (cats.status   === 'fulfilled') setCategories(cats.value);
        if (depts.status  === 'fulfilled') setDepartments(depts.value);

        // Load budgets (role-specific)
        let bs: Budget[] = [];
        try {
          bs = role === 'Admin' ? await apiGetAdminBudgets() : await apiGetBudgets();
        } catch {/* ignore */}
        buildBudgetMap(bs);
        setBudgets(bs);

        // Load expenses for all budgets
        await loadExpenses(bs);

        // Load users (Admin + Manager)
        if (role === 'Admin' || role === 'Manager') {
          try {
            const us = await apiGetUsers();
            setUsers(us);
          } catch {/* ignore */}
        }

        // Load notifications (all roles)
        try {
          const notifs = await apiGetNotifications();
          setNotifications(notifs);
        } catch {/* ignore */}

        // Load audit logs (Admin + Manager)
        if (role === 'Admin' || role === 'Manager') {
          try {
            const page = await apiGetAuditLogs();
            setAuditLogs(page.data);
          } catch {/* ignore */}
        }
      } finally {
        setDataLoading(false);
      }
    };

    loadAll();
  }, [isAuthenticated, currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── refresh helpers ───────────────────────────────────────────────────────

  const refreshBudgets = useCallback(async () => {
    if (!currentUser) return;
    try {
      const bs = currentUser.role === 'Admin' ? await apiGetAdminBudgets() : await apiGetBudgets();
      buildBudgetMap(bs);
      setBudgets(bs);
    } catch {/* ignore */}
  }, [currentUser]);

  const refreshExpenses = useCallback(async () => {
    await loadExpenses(budgets);
  }, [budgets, loadExpenses]);

  const refreshNotifications = useCallback(async () => {
    try {
      const notifs = await apiGetNotifications();
      setNotifications(notifs);
    } catch {/* ignore */}
  }, []);

  const refreshAuditLogs = useCallback(async () => {
    try {
      const page = await apiGetAuditLogs();
      setAuditLogs(page.data);
    } catch {/* ignore */}
  }, []);

  // ── derived ───────────────────────────────────────────────────────────────

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // ── legacy no-ops ─────────────────────────────────────────────────────────

  const addAuditLog    = useCallback((_: any) => {/* no-op – audit is server-side */}, []);
  const addNotification= useCallback((_: any) => {/* no-op – notifications from server */}, []);

  // ── notification actions ──────────────────────────────────────────────────

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await apiMarkNotificationRead(id);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
    } catch {/* ignore */}
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiMarkAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {/* ignore */}
  }, []);

  // ── Budget CRUD ───────────────────────────────────────────────────────────

  const doCreateBudget = useCallback(async (form: {
    code: string; title: string; departmentName: string;
    amountAllocated: number; startDate: string; endDate: string; notes?: string;
  }) => {
    const dept = departments.find((d) => d.departmentName === form.departmentName);
    if (!dept) throw new Error('Department not found');
    await apiCreateBudget({
      title:           form.title,
      code:            form.code,
      departmentID:    dept.departmentID,
      amountAllocated: form.amountAllocated,
      startDate:       `${form.startDate}T09:00:00`,
      endDate:         `${form.endDate}T18:00:00`,
      notes:           form.notes,
    });
    await refreshBudgets();
    return true;
  }, [departments, refreshBudgets]);

  const doUpdateBudget = useCallback(async (id: string, form: {
    code: string; title: string; departmentName: string;
    amountAllocated: number; startDate: string; endDate: string; statusNum: number; notes?: string;
  }) => {
    const dept = departments.find((d) => d.departmentName === form.departmentName);
    if (!dept) throw new Error('Department not found');
    await apiUpdateBudget(id, {
      title:           form.title,
      code:            form.code,
      departmentID:    dept.departmentID,
      amountAllocated: form.amountAllocated,
      startDate:       `${form.startDate}T09:00:00`,
      endDate:         `${form.endDate}T18:00:00`,
      status:          form.statusNum,
      notes:           form.notes,
    });
    await refreshBudgets();
    return true;
  }, [departments, refreshBudgets]);

  const doDeleteBudget = useCallback(async (id: string) => {
    await apiDeleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    setExpenses((prev) => prev.filter((e) => e.budgetId !== id));
    return true;
  }, []);

  // ── Category CRUD ─────────────────────────────────────────────────────────

  const doCreateCategory = useCallback(async (form: { code: string; name: string }) => {
    const res = await apiCreateCategory({ categoryName: form.name, categoryCode: form.code });
    const newCat = { id: String(res.categoryId), code: form.code, name: form.name, isActive: true, createdAt: new Date().toISOString() };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  }, []);

  const doUpdateCategory = useCallback(async (id: string, form: { code: string; name: string; isActive: boolean }) => {
    await apiUpdateCategory(id, { categoryName: form.name, categoryCode: form.code, isActive: form.isActive });
    setCategories((prev) => prev.map((c) => c.id === id ? { ...c, code: form.code, name: form.name, isActive: form.isActive } : c));
    return true;
  }, []);

  const doDeleteCategory = useCallback(async (id: string) => {
    await apiDeleteCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    return true;
  }, []);

  // ── Expense CRUD ──────────────────────────────────────────────────────────

  const doCreateExpense = useCallback(async (form: {
    budgetId: string; categoryId: string; description: string;
    amount: number; merchantName: string; expenseDate: string;
  }) => {
    const res = await apiCreateExpense({
      budgetId:    parseInt(form.budgetId),
      categoryId:  parseInt(form.categoryId),
      title:       form.description,
      amount:      form.amount,
      merchantName:form.merchantName,
      expenseDate: `${form.expenseDate}T00:00:00`,
    });
    // Refresh expenses for this budget
    const budget = budgets.find((b) => b.id === form.budgetId);
    if (budget) {
      const fresh = await apiGetExpenses(form.budgetId, budgetMapRef.current);
      setExpenses((prev) => {
        const without = prev.filter((e) => e.budgetId !== form.budgetId);
        return [...fresh, ...without].sort(
          (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
      });
    }
    return true;
  }, [budgets]);

  const doApproveExpense = useCallback(async (id: string, comments: string) => {
    await apiUpdateExpenseStatus(id, { status: 2, comments });
    setExpenses((prev) =>
      prev.map((e) => e.id === id ? {
        ...e,
        status:         'Approved',
        reviewedBy:     currentUser?.id,
        reviewedByName: currentUser?.name,
        reviewedAt:     new Date().toISOString(),
        comments:       comments || undefined,
      } : e)
    );
    // Also refresh budgets so amountSpent updates
    await refreshBudgets();
    return true;
  }, [currentUser, refreshBudgets]);

  const doRejectExpense = useCallback(async (id: string, reason: string) => {
    await apiUpdateExpenseStatus(id, { status: 3, reason });
    setExpenses((prev) =>
      prev.map((e) => e.id === id ? {
        ...e,
        status:         'Rejected',
        reviewedBy:     currentUser?.id,
        reviewedByName: currentUser?.name,
        reviewedAt:     new Date().toISOString(),
        reason:         reason || undefined,
      } : e)
    );
    return true;
  }, [currentUser]);

  // ── User CRUD ─────────────────────────────────────────────────────────────

  const doCreateUser = useCallback(async (form: {
    employeeId: string; name: string; email: string; password: string;
    role: string; departmentName: string; managerEmployeeId?: string;
  }) => {
    const roleIDMap: Record<string, number> = { Admin: 1, Manager: 2, Employee: 3 };
    const dept = departments.find((d) => d.departmentName === form.departmentName);
    if (!dept) throw new Error('Department not found');
    const parts = form.name.trim().split(/\s+/);
    const firstName = parts[0];
    const lastName  = parts.slice(1).join(' ') || parts[0];
    const res = await apiRegisterUser({
      employeeId:        form.employeeId,
      firstName,
      lastName,
      email:             form.email,
      password:          form.password,
      roleID:            roleIDMap[form.role] ?? 3,
      departmentID:      dept.departmentID,
      managerEmployeeId: form.managerEmployeeId || null,
    });
    // Refresh users
    try {
      const us = await apiGetUsers();
      setUsers(us);
    } catch {/* ignore */}
    return true;
  }, [departments]);

  const doDeleteUser = useCallback(async (employeeId: string) => {
    await apiDeleteUserByEmployeeId(employeeId);
    setUsers((prev) => prev.filter((u) => u.employeeId !== employeeId));
    return true;
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        budgets, setBudgets,
        expenses, setExpenses,
        categories, setCategories,
        notifications, setNotifications,
        auditLogs, setAuditLogs,
        users, setUsers,
        departments,
        dataLoading,
        unreadCount,
        addAuditLog,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        doCreateBudget, doUpdateBudget, doDeleteBudget,
        doCreateCategory, doUpdateCategory, doDeleteCategory,
        doCreateExpense, doApproveExpense, doRejectExpense,
        doCreateUser, doDeleteUser,
        refreshBudgets, refreshExpenses, refreshNotifications, refreshAuditLogs,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}