import { createBrowserRouter, Navigate } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import BudgetsPage from './pages/BudgetsPage';
import ExpensesPage from './pages/ExpensesPage';
import CategoriesPage from './pages/CategoriesPage';
import DepartmentsPage from './pages/DepartmentsPage';
import UsersPage from './pages/UsersPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import AuditLogsPage from './pages/AuditLogsPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: LoginPage,
  },
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', Component: DashboardPage },
      { path: 'budgets', Component: BudgetsPage },
      { path: 'expenses', Component: ExpensesPage },
      { path: 'categories', Component: CategoriesPage },
      { path: 'departments', Component: DepartmentsPage },
      { path: 'users', Component: UsersPage },
      { path: 'reports', Component: ReportsPage },
      { path: 'notifications', Component: NotificationsPage },
      { path: 'audit-logs', Component: AuditLogsPage },
      { path: 'profile', Component: ProfilePage },
    ],
  },
  {
    path: '404',
    Component: NotFoundPage,
  },
  {
    path: '*',
    element: <Navigate to="/404" replace />,
  },
]);