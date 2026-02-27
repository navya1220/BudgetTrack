export type UserRole = 'Admin' | 'Manager' | 'Employee';

export interface User {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  managerId?: string;
  managerName?: string;
  managerEmployeeId?: string;
  createdAt: string;
  status: 'Active' | 'Inactive';
  avatar?: string;
}

export type BudgetStatus = 'Draft' | 'Active' | 'Closed' | 'Suspended';

export interface Budget {
  id: string;
  code: string;
  title: string;
  department: string;
  amountAllocated: number;
  amountSpent: number;
  startDate: string;
  endDate: string;
  status: BudgetStatus;
  notes?: string;
  createdBy: string;
  createdByName: string;
  managerId: string;
  managerName: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export interface Expense {
  id: string;
  budgetId: string;
  budgetCode: string;
  budgetTitle: string;
  categoryId: string;
  categoryName: string;
  description: string;
  amount: number;
  expenseDate: string;
  merchantName: string;
  status: ExpenseStatus;
  submittedBy: string;
  submittedByName: string;
  submittedAt: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  comments?: string;
  reason?: string;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export type NotificationType =
  | 'budget_created'
  | 'expense_submitted'
  | 'expense_approved'
  | 'expense_rejected'
  | 'budget_closed'
  | 'budget_updated';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  userId: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface ReportData {
  month: string;
  budgeted: number;
  actual: number;
  variance: number;
}

export interface DepartmentReport {
  department: string;
  totalBudget: number;
  totalSpent: number;
  utilization: number;
  expenseCount: number;
}