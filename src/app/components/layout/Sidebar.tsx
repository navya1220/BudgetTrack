import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import {
  LayoutDashboard,
  Wallet,
  Receipt,
  Tag,
  Users,
  BarChart3,
  Bell,
  ClipboardList,
  UserCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Building2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  roles: string[];
}

const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { to: '/dashboard', icon: <LayoutDashboard size={17} />, label: 'Dashboard', roles: ['Admin', 'Manager', 'Employee'] },
    ],
  },
  {
    label: 'Finance',
    items: [
      { to: '/budgets',     icon: <Wallet    size={17} />, label: 'Budgets',     roles: ['Admin', 'Manager', 'Employee'] },
      { to: '/expenses',    icon: <Receipt   size={17} />, label: 'Expenses',    roles: ['Admin', 'Manager', 'Employee'] },
      { to: '/categories',  icon: <Tag       size={17} />, label: 'Categories',  roles: ['Admin'] },
      { to: '/departments', icon: <Building2 size={17} />, label: 'Departments', roles: ['Admin'] },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { to: '/reports', icon: <BarChart3 size={17} />, label: 'Reports', roles: ['Admin', 'Manager'] },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/users',      icon: <Users         size={17} />, label: 'Users',      roles: ['Admin'] },
      { to: '/audit-logs', icon: <ClipboardList size={17} />, label: 'Audit Logs', roles: ['Admin'] },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/notifications', icon: <Bell       size={17} />, label: 'Notifications', roles: ['Admin', 'Manager', 'Employee'] },
      { to: '/profile',       icon: <UserCircle size={17} />, label: 'Profile',        roles: ['Admin', 'Manager', 'Employee'] },
    ],
  },
];

interface SidebarProps {
  onCloseMobile?: () => void;
}

export function Sidebar({ onCloseMobile }: SidebarProps) {
  const { currentUser, logout } = useAuth();
  const { notifications } = useAppData();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      currentUser ? item.roles.includes(currentUser.role) : false
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <aside
      className={`flex flex-col bg-[#0f172a] text-slate-300 transition-all duration-300 h-screen flex-shrink-0 ${
        collapsed ? 'w-[60px]' : 'w-60'
      }`}
    >
      {/* Brand */}
      <div
        className={`flex items-center gap-3 px-3 py-4 border-b border-slate-700/60 flex-shrink-0 ${
          collapsed ? 'justify-center' : 'px-4'
        }`}
      >
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
          <Building2 size={15} className="text-white" />
        </div>
        {!collapsed && (
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-sm leading-tight">BudgetTrack</p>
          </div>
        )}
        {/* Mobile close */}
        {!collapsed && onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-700/50 text-slate-400 flex-shrink-0"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-1 scrollbar-none">
        {visibleGroups.flatMap((group) =>
          group.items.map((item) => {
            const liveUnread = notifications.filter((n) => !n.isRead).length;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all text-sm group relative ${
                    collapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex-shrink-0 p-0.5">{item.icon}</span>
                    {!collapsed && (
                      <span className="flex-1 min-w-0 truncate">{item.label}</span>
                    )}
                    {/* Notification badge */}
                    {item.to === '/notifications' && liveUnread > 0 && (
                      <span className={`flex-shrink-0 w-2 h-2 rounded-full ${isActive ? 'bg-white/70' : 'bg-red-500'}`} />
                    )}
                    {/* Collapsed tooltip */}
                    {collapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
                        {item.label}
                        {item.to === '/notifications' && liveUnread > 0 && (
                          <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-red-500 align-middle" />
                        )}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            );
          })
        )}
      </nav>

      {/* Bottom actions */}
      <div className="border-t border-slate-700/60 p-2 flex-shrink-0 space-y-0.5">
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg w-full text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all text-sm ${
            collapsed ? 'justify-center' : ''
          }`}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={17} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={`hidden lg:flex items-center gap-3 px-3 py-2 rounded-lg w-full text-slate-500 hover:bg-slate-700/50 hover:text-slate-300 transition-all text-sm ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          {collapsed ? (
            <ChevronRight size={17} />
          ) : (
            <>
              <ChevronLeft size={17} />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
