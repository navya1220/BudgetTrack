import { tokenService } from './tokenService';
import type { User, Budget, Expense, Category, AppNotification, AuditLog } from '../types';
import type { UserRole, BudgetStatus, ExpenseStatus, NotificationType } from '../types';

export const BASE_URL = 'http://localhost:5131/api';

// ─── Token-refreshing fetch ─────────────────────────────────────────────────

let isRefreshing = false;
let queue: { resolve: () => void; reject: (e: Error) => void }[] = [];

function drainQueue(err: Error | null) {
  queue.forEach((p) => (err ? p.reject(err) : p.resolve()));
  queue = [];
}

async function rawRequest<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const token = tokenService.getAccessToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body != null ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retry) {
    if (isRefreshing) {
      return new Promise<T>((resolve, reject) => {
        queue.push({
          resolve: () => rawRequest<T>(method, path, body, false).then(resolve).catch(reject),
          reject,
        });
      });
    }
    isRefreshing = true;
    try {
      const accessToken  = tokenService.getAccessToken();
      const refreshToken = tokenService.getRefreshToken();
      if (!refreshToken || !accessToken) throw new Error('No tokens');
      const r = await fetch(`${BASE_URL}/auth/token/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, refreshToken }),
      });
      if (!r.ok) throw new Error('Refresh failed');
      const data = await r.json();
      // Handle multiple response shapes for refresh token
      const newAccessToken =
        data.token?.accessToken ??
        (typeof data.token === 'string' ? data.token : null) ??
        data.accessToken ??
        null;
      const newRefreshToken =
        data.token?.refreshToken ??
        data.refreshToken ??
        '';
      if (!newAccessToken) throw new Error('Refresh returned no token');
      tokenService.setTokens(newAccessToken, newRefreshToken);
      drainQueue(null);
      return rawRequest<T>(method, path, body, false);
    } catch (err) {
      drainQueue(err as Error);
      tokenService.clearTokens();
      window.location.href = '/login';
      throw err;
    } finally {
      isRefreshing = false;
    }
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const d = await res.json();
      msg = d.message || d.title || msg;
    } catch {/* ignore */}
    throw new Error(msg);
  }

  if (res.status === 204 || res.headers.get('content-length') === '0') return undefined as T;
  return res.json();
}

const api = {
  get:    <T>(p: string)             => rawRequest<T>('GET', p),
  post:   <T>(p: string, b: unknown) => rawRequest<T>('POST', p, b),
  put:    <T>(p: string, b: unknown) => rawRequest<T>('PUT', p, b),
  delete: <T>(p: string)             => rawRequest<T>('DELETE', p),
};

// ─── Utility: unwrap paged or plain-array response ───────────────────────────

function unwrapArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data))  return data.data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
}

// ─── Mappers ────────────────────────────────────────────────────────────────

export function mapApiUser(u: any): User {
  return {
    id:                String(u.id ?? u.userId),
    employeeId:        u.employeeId,
    name:              u.fullName || `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim(),
    email:             u.email,
    role:              (u.roleName ?? 'Employee') as UserRole,
    department:        u.departmentName ?? '',
    managerId:         u.managerId != null ? String(u.managerId) : undefined,
    managerName:       u.managerName?.trim() || undefined,
    managerEmployeeId: u.managerEmployeeId ?? undefined,
    createdAt:         u.createdDate ?? u.createdAt ?? new Date().toISOString(),
    status:            (u.status === 1 || u.isActive === true) ? 'Active' : 'Inactive',
  };
}

const BUDGET_STATUS_MAP: Record<number, BudgetStatus> = { 1: 'Active', 2: 'Closed' };
export function mapApiBudget(b: any): Budget {
  return {
    id:              String(b.budgetID),
    code:            b.code,
    title:           b.title,
    department:      b.departmentName ?? '',
    amountAllocated: b.amountAllocated,
    amountSpent:     b.amountSpent,
    startDate:       (b.startDate ?? '').split('T')[0],
    endDate:         (b.endDate   ?? '').split('T')[0],
    status:          BUDGET_STATUS_MAP[b.status] ?? (b.statusName as BudgetStatus) ?? 'Active',
    notes:           b.notes ?? undefined,
    createdBy:       String(b.createdByUserID ?? ''),
    createdByName:   b.createdByName ?? '',
    managerId:       String(b.createdByUserID ?? ''),
    managerName:     b.createdByName ?? '',
    createdAt:       b.createdDate ?? new Date().toISOString(),
    updatedAt:       b.updatedDate ?? new Date().toISOString(),
  };
}

const EXPENSE_STATUS_MAP: Record<number, ExpenseStatus> = {
  1: 'Pending', 2: 'Approved', 3: 'Rejected', 4: 'Cancelled',
};
export function mapApiExpense(e: any, budgetMap?: Record<string, Budget>): Expense {
  const budget = budgetMap?.[String(e.budgetID)];
  return {
    id:              String(e.expenseID),
    budgetId:        String(e.budgetID),
    budgetCode:      budget?.code ?? e.budgetCode ?? '',
    budgetTitle:     budget?.title ?? e.budgetTitle ?? '',
    categoryId:      String(e.categoryID),
    categoryName:    e.categoryName ?? '',
    description:     e.title ?? e.description ?? '',
    amount:          e.amount,
    expenseDate:     (e.expenseDate ?? '').split('T')[0],
    merchantName:    e.merchantName ?? '',
    status:          EXPENSE_STATUS_MAP[e.status] ?? (e.statusName as ExpenseStatus) ?? 'Pending',
    submittedBy:     String(e.submittedByUserID),
    submittedByName: e.submittedByUserName ?? '',
    submittedAt:     e.submittedDate ?? new Date().toISOString(),
    reviewedBy:      e.approvedByUserID != null ? String(e.approvedByUserID) : undefined,
    reviewedByName:  e.approvedByUserName ?? undefined,
    comments:        e.approvalComments ?? undefined,
    reason:          e.rejectionReason ?? undefined,
  };
}

export function mapApiCategory(c: any): Category {
  return {
    id:        String(c.categoryID),
    code:      c.categoryCode,
    name:      c.categoryName,
    isActive:  c.isActive ?? true,
    createdAt: c.createdDate ?? new Date().toISOString(),
  };
}

const NOTIF_TYPE_MAP: Record<number, NotificationType> = {
  1: 'expense_submitted',
  2: 'expense_approved',
  3: 'expense_rejected',
  4: 'budget_created',
  5: 'budget_updated',
  6: 'budget_closed',
};
const NOTIF_TITLE_MAP: Record<NotificationType, string> = {
  expense_submitted: 'New Expense Submitted',
  expense_approved:  'Expense Approved',
  expense_rejected:  'Expense Rejected',
  budget_created:    'Budget Created',
  budget_updated:    'Budget Updated',
  budget_closed:     'Budget Closed',
};
export function mapApiNotification(n: any): AppNotification {
  const type = NOTIF_TYPE_MAP[n.type] ?? 'budget_updated';
  return {
    id:        String(n.notificationID ?? n.id),
    type,
    title:     NOTIF_TITLE_MAP[type],
    message:   n.message,
    isRead:    n.isRead ?? n.isReadNotification ?? false,
    createdAt: n.createdDate ?? n.createdAt ?? new Date().toISOString(),
    userId:    String(n.userID ?? n.userId ?? ''),
  };
}

export function mapApiAuditLog(l: any): AuditLog {
  const numericActionMap: Record<number, string> = {
    1: 'CREATE', 2: 'UPDATE', 3: 'DELETE', 4: 'LOGIN', 5: 'LOGOUT',
  };
  const stringActionMap: Record<string, string> = {
    Create: 'CREATE', Update: 'UPDATE', Delete: 'DELETE',
    Login:  'LOGIN',  Logout: 'LOGOUT', PasswordReset: 'PASSWORDRESET',
    Approve: 'APPROVE', Reject: 'REJECT',
  };
  const rawAction = l.action;
  const action =
    typeof rawAction === 'number'
      ? (numericActionMap[rawAction] ?? `ACTION_${rawAction}`)
      : (stringActionMap[rawAction] ?? rawAction?.toUpperCase?.() ?? String(rawAction));

  return {
    id:        String(l.auditLogID ?? l.id),
    userId:    String(l.userID ?? l.userId ?? ''),
    userName:  l.userName ?? '',
    action,
    module:    l.entityType ?? l.module ?? 'System',
    details:   l.notes ?? l.details ?? '',
    ipAddress: l.ipAddress ?? '—',
    createdAt: l.timestamp ?? l.createdAt ?? l.createdDate ?? new Date().toISOString(),
  };
}

// ─── Department type ─────────────────────────────────────────────────────────

export interface Department {
  departmentID:   number;
  departmentName: string;
  departmentCode: string;
  isActive:       boolean;
}

// ─── Auth API ────────────────────────────────────────────────────────────────

// Login bypasses rawRequest — no stale token attached, no 401-refresh loop.
export async function apiLogin(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { const d = await res.json(); msg = d.message || d.title || msg; } catch {/* ignore */}
    throw new Error(msg);
  }
  return res.json();
}
export async function apiLogout() {
  return api.post<any>('/auth/logout', {});
}
export async function apiChangePassword(oldPassword: string, newPassword: string) {
  return api.post<any>('/auth/resetpassword', { oldPassword, newPassword });
}
export async function apiGetProfile(): Promise<User> {
  const data = await api.get<any>('/users/profile');
  // Profile may be at data.data or directly in data
  const raw = data?.data ?? data;
  return mapApiUser(raw);
}

// ─── Budget API ──────────────────────────────────────────────────────────────

export async function apiGetBudgets(): Promise<Budget[]> {
  const data = await api.get<any>('/budgets?pageSize=100&sortOrder=desc');
  return unwrapArray(data).map(mapApiBudget);
}
export async function apiGetAdminBudgets(): Promise<Budget[]> {
  const data = await api.get<any>('/budgets/admin?pageSize=100&sortOrder=desc');
  return unwrapArray(data).map(mapApiBudget);
}
export async function apiCreateBudget(payload: {
  title: string; code: string; departmentID: number;
  amountAllocated: number; startDate: string; endDate: string; notes?: string;
}) {
  return api.post<any>('/budgets', payload);
}
export async function apiUpdateBudget(budgetID: string, payload: {
  title: string; code: string; departmentID: number;
  amountAllocated: number; startDate: string; endDate: string; status: number; notes?: string;
}) {
  return api.put<any>(`/budgets/${budgetID}`, payload);
}
export async function apiDeleteBudget(budgetID: string) {
  return api.delete<any>(`/budgets/${budgetID}`);
}

// ─── Expense API ─────────────────────────────────────────────────────────────

export async function apiGetExpenses(budgetId: string, budgetMap?: Record<string, Budget>): Promise<Expense[]> {
  const data = await api.get<any>(`/expenses/${budgetId}?pageSize=100&sortOrder=desc`);
  return unwrapArray(data).map((e: any) => mapApiExpense(e, budgetMap));
}
export async function apiCreateExpense(payload: {
  budgetId: number; categoryId: number; title: string;
  amount: number; merchantName: string; expenseDate: string;
}) {
  return api.post<any>('/expenses', payload);
}
export async function apiUpdateExpenseStatus(expenseId: string, payload: {
  status: number; comments?: string; reason?: string;
}) {
  return api.put<any>(`/expenses/status/${expenseId}`, payload);
}

// ─── Category API ─────────────────────────────────────────────────────────────

export async function apiGetCategories(): Promise<Category[]> {
  const data = await api.get<any>('/categories');
  return unwrapArray(data).map(mapApiCategory);
}
export async function apiCreateCategory(payload: { categoryName: string; categoryCode: string }) {
  return api.post<any>('/categories', payload);
}
export async function apiUpdateCategory(id: string, payload: { categoryName: string; categoryCode: string; isActive: boolean }) {
  return api.put<any>(`/categories/${id}`, payload);
}
export async function apiDeleteCategory(id: string) {
  return api.delete<any>(`/categories/${id}`);
}

// ─── Department API ──────────────────────────────────────────────────────────

export async function apiGetDepartments(): Promise<Department[]> {
  const data = await api.get<any>('/departments');
  return unwrapArray(data) as Department[];
}
export async function apiCreateDepartment(payload: { departmentName: string; departmentCode: string }) {
  return api.post<any>('/departments', payload);
}
export async function apiUpdateDepartment(id: number, payload: { departmentName: string; departmentCode: string; isActive: boolean }) {
  return api.put<any>(`/departments/${id}`, payload);
}
export async function apiDeleteDepartment(id: number) {
  return api.delete<any>(`/departments/${id}`);
}

// ─── User API ────────────────────────────────────────────────────────────────

export async function apiGetUsers(): Promise<User[]> {
  const data = await api.get<any>('/users?pageSize=100&sortOrder=desc');
  return unwrapArray(data).map(mapApiUser);
}
export async function apiGetManagers(): Promise<any[]> {
  const data = await api.get<any>('/users/managers');
  return unwrapArray(data);
}
export async function apiRegisterUser(payload: {
  employeeId: string; firstName: string; lastName: string;
  email: string; password: string; roleID: number; departmentID: number;
  managerEmployeeId?: string | null;
}) {
  return api.post<any>('/auth/createuser', payload);
}
export async function apiDeleteUserByEmployeeId(employeeId: string) {
  return api.delete<any>(`/users/${employeeId}`);
}

// ─── Notification API ────────────────────────────────────────────────────────

export async function apiGetNotifications(): Promise<AppNotification[]> {
  const data = await api.get<any>('/notifications?pageSize=100&sortOrder=desc');
  return unwrapArray(data).map(mapApiNotification);
}
export async function apiMarkNotificationRead(id: string) {
  return api.put<any>(`/notifications/read/${id}`, {});
}
export async function apiMarkAllNotificationsRead() {
  return api.put<any>('/notifications/readAll', {});
}

// ─── Audit Log API ───────────────────────────────────────────────────────────

export interface AuditLogsPage {
  data:       AuditLog[];
  totalCount: number;
  pageNumber: number;
  pageSize:   number;
  totalPages: number;
}

export async function apiGetAuditLogs(pageNumber = 1, pageSize = 10): Promise<AuditLogsPage> {
  const raw = await api.get<any>(`/audits?pageNumber=${pageNumber}&pageSize=${pageSize}`);
  const rows = unwrapArray(raw);
  const total = raw?.totalCount ?? raw?.totalRecords ?? rows.length;
  return {
    data:       rows.map(mapApiAuditLog),
    totalCount: total,
    pageNumber:  raw?.pageNumber ?? pageNumber,
    pageSize:    raw?.pageSize   ?? pageSize,
    totalPages:  raw?.totalPages ?? Math.ceil(total / pageSize),
  };
}

// ─── Report API ──────────────────────────────────────────────────────────────

export async function apiGetPeriodReport(startDate: string, endDate: string) {
  return api.get<any>(`/reports/period?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`);
}
export async function apiGetDepartmentReport() {
  return api.get<any>('/reports/department');
}
export async function apiGetBudgetReport(budgetCode: string) {
  return api.get<any>(`/reports/budget?budgetCode=${encodeURIComponent(budgetCode)}`);
}