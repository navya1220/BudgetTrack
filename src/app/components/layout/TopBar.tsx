import React, { useState, useRef, useEffect } from 'react';
import {
  Bell, ChevronDown, LogOut, User, Menu,
  LayoutDashboard, Wallet, Receipt, Tag, Users, BarChart3,
  ClipboardList, UserCircle,
} from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import type { UserRole } from '../../types';

const ROUTE_META: Record<string, { title: string; icon: React.ReactNode }> = {
  '/dashboard': { title: 'Dashboard', icon: <LayoutDashboard size={15} className="text-slate-400" /> },
  '/budgets': { title: 'Budgets', icon: <Wallet size={15} className="text-slate-400" /> },
  '/expenses': { title: 'Expenses', icon: <Receipt size={15} className="text-slate-400" /> },
  '/categories': { title: 'Categories', icon: <Tag size={15} className="text-slate-400" /> },
  '/users': { title: 'User Management', icon: <Users size={15} className="text-slate-400" /> },
  '/reports': { title: 'Reports & Analytics', icon: <BarChart3 size={15} className="text-slate-400" /> },
  '/notifications': { title: 'Notifications', icon: <Bell size={15} className="text-slate-400" /> },
  '/audit-logs': { title: 'Audit Logs', icon: <ClipboardList size={15} className="text-slate-400" /> },
  '/profile': { title: 'Profile & Settings', icon: <UserCircle size={15} className="text-slate-400" /> },
};

interface TopBarProps {
  onToggleSidebar?: () => void;
}

export function TopBar({ onToggleSidebar }: TopBarProps) {
  const { currentUser, logout, switchRole } = useAuth();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const routeMeta = ROUTE_META[location.pathname] || { title: 'BudgetTrack', icon: null };

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const ROLES: UserRole[] = ['Admin', 'Manager', 'Employee'];

  const getRoleColor = (role: string) => {
    if (role === 'Admin') return 'text-blue-600 bg-blue-50 border-blue-200';
    if (role === 'Manager') return 'text-purple-600 bg-purple-50 border-purple-200';
    return 'text-emerald-600 bg-emerald-50 border-emerald-200';
  };

  const getNotifIcon = (type: string) => {
    if (type.includes('approved')) return '✅';
    if (type.includes('rejected')) return '❌';
    if (type.includes('submitted')) return '📤';
    if (type.includes('closed')) return '🔒';
    if (type.includes('created')) return '🆕';
    return '🔔';
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  const recentNotifs = notifications.slice(0, 6);

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center px-4 gap-3 sticky top-0 z-30 flex-shrink-0">
      {/* Mobile hamburger */}
      <button
        onClick={onToggleSidebar}
        className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors flex-shrink-0"
      >
        <Menu size={18} className="text-slate-600" />
      </button>

      {/* Page title / breadcrumb */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {routeMeta.icon && (
          <span className="hidden sm:flex flex-shrink-0">{routeMeta.icon}</span>
        )}
        <div className="flex items-center gap-1.5 text-sm min-w-0">
          <Link to="/" className="text-slate-400 text-xs hidden sm:inline hover:text-blue-600 transition-colors">BudgetTrack</Link>
          <span className="text-slate-300 text-xs hidden sm:inline">/</span>
          <span className="font-semibold text-slate-800 truncate">{routeMeta.title}</span>
        </div>
      </div>

      {/* Notifications */}
      <div className="relative flex-shrink-0" ref={notifRef}>
        <button
          onClick={() => {
            setShowNotifications(!showNotifications);
            setShowUserMenu(false);
          }}
          className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
        >
          <Bell size={17} className="text-slate-600" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center leading-none px-0.5 font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {showNotifications && (
          <div className="absolute right-0 top-11 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-800 text-sm">Notifications</span>
                {unreadCount > 0 && (
                  <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full font-medium">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllNotificationsRead}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-50">
              {recentNotifs.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500">
                  No notifications
                </div>
              ) : recentNotifs.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={`px-4 py-3 cursor-pointer hover:bg-slate-50/80 transition-colors ${
                    !n.isRead ? 'bg-blue-50/40' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-semibold truncate ${!n.isRead ? 'text-slate-900' : 'text-slate-600'}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{formatTime(n.createdAt)}</p>
                    </div>
                    {!n.isRead && (
                      <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50">
              <button
                onClick={() => {
                  navigate('/notifications');
                  setShowNotifications(false);
                }}
                className="text-xs text-blue-600 hover:text-blue-700 w-full text-center font-medium"
              >
                View all notifications →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Menu */}
      {currentUser && (
        <div className="relative flex-shrink-0" ref={userRef}>
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 rounded-lg hover:bg-slate-100 px-2 py-1.5 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="text-white text-xs font-bold">
                {currentUser.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-700 leading-tight">{currentUser.name}</p>
              <p className={`text-xs px-1.5 rounded border font-medium ${getRoleColor(currentUser.role)}`}>
                {currentUser.role}
              </p>
            </div>
            <ChevronDown size={13} className="text-slate-400 hidden md:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-11 w-60 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-bold">
                      {currentUser.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{currentUser.name}</p>
                    <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                  </div>
                </div>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => {
                    navigate('/profile');
                    setShowUserMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 w-full transition-colors"
                >
                  <User size={14} className="text-slate-400" /> Profile & Settings
                </button>

                {/* Role Switcher */}
                <div className="border-t border-slate-100 mt-1 pt-1">
                  <p className="px-3 py-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wide">
                    Demo · Switch Role
                  </p>
                  {ROLES.map((role) => (
                    <button
                      key={role}
                      onClick={() => {
                        switchRole(role);
                        setShowUserMenu(false);
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs w-full transition-colors ${
                        currentUser.role === role
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
                          role === 'Admin' ? 'bg-blue-600' : role === 'Manager' ? 'bg-purple-600' : 'bg-emerald-600'
                        }`}
                      >
                        {role[0]}
                      </span>
                      {role}
                      {currentUser.role === role && (
                        <span className="ml-auto text-blue-500 font-bold">✓</span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="border-t border-slate-100 mt-1 pt-1">
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 w-full transition-colors"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}