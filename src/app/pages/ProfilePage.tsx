import React, { useState, useEffect } from 'react';
import {
  UserCircle, Shield, Briefcase, User, Key,
  Lock, Eye, EyeOff, Loader2,
  Building2, Mail, Hash, RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiGetProfile, apiChangePassword } from '../services/apiService';
import type { User as UserType } from '../types';
import { toast } from 'sonner';

export default function ProfilePage() {
  const { currentUser } = useAuth();

  // ── Live profile fetched from GET /api/users/profile ─────────────────────
  const [profile,        setProfile]        = useState<UserType | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError,   setProfileError]   = useState<string | null>(null);

  const fetchProfile = async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await apiGetProfile();
      setProfile(data);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to load profile');
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  // Prefer live profile data; fall back to AuthContext while loading
  const p = profile ?? currentUser;

  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  // ── Password reset state ──────────────────────────────────────────────────
  const [passwords,     setPasswords]     = useState({ current: '', next: '', confirm: '' });
  const [showPwd,       setShowPwd]       = useState({ current: false, next: false, confirm: false });
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  // ── Role display config ───────────────────────────────────────────────────
  const ROLE_CONFIG: Record<string, { gradient: string; icon: React.ReactNode }> = {
    Admin:    { gradient: 'from-blue-500 to-blue-700',      icon: <Shield    size={22} className="text-white" /> },
    Manager:  { gradient: 'from-purple-500 to-purple-700',  icon: <Briefcase size={22} className="text-white" /> },
    Employee: { gradient: 'from-emerald-500 to-emerald-700', icon: <User     size={22} className="text-white" /> },
  };
  const roleConfig = ROLE_CONFIG[p?.role ?? 'Employee'];

  const ROLE_BADGE: Record<string, string> = {
    Admin:    'bg-blue-100 text-blue-700 border-blue-200',
    Manager:  'bg-purple-100 text-purple-700 border-purple-200',
    Employee: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };

  // ── Password submit ───────────────────────────────────────────────────────
  const handlePasswordUpdate = async () => {
    if (!passwords.current)          { toast.error('Enter your current password'); return; }
    if (passwords.next.length < 8)   { toast.error('New password must be at least 8 characters'); return; }
    if (passwords.next !== passwords.confirm) { toast.error('Passwords do not match'); return; }

    setPwdSubmitting(true);
    try {
      await apiChangePassword(passwords.current, passwords.next);
      toast.success('Password updated successfully');
      setPasswords({ current: '', next: '', confirm: '' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password');
    } finally {
      setPwdSubmitting(false);
    }
  };

  const TABS = [
    { key: 'profile'  as const, label: 'Profile',  icon: <UserCircle size={14} /> },
    { key: 'security' as const, label: 'Security', icon: <Key        size={14} /> },
  ];

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-slate-800 font-bold flex items-center gap-2">
          <UserCircle size={20} className="text-blue-600" /> Profile & Settings
        </h1>
        {activeTab === 'profile' && (
          <button
            onClick={fetchProfile}
            disabled={profileLoading}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={profileLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        )}
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-5 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── Profile Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">

          {/* Loading skeleton */}
          {profileLoading && !profile && (
            <div className="p-8 flex flex-col items-center gap-3 text-slate-400">
              <Loader2 size={24} className="animate-spin text-blue-500" />
              <span className="text-sm">Loading profile…</span>
            </div>
          )}

          {/* Error state */}
          {profileError && !profile && (
            <div className="p-6 text-center text-sm text-red-500">
              {profileError} —{' '}
              <button onClick={fetchProfile} className="underline text-blue-600">retry</button>
            </div>
          )}

          {/* Content */}
          {p && (
            <>
              {/* ── Profile Identity Header ── */}
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-5">
                  {/* Avatar */}
                  <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${roleConfig.gradient} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                    <span className="text-white text-2xl font-black">
                      {p.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>

                  {/* Name + role badge */}
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-slate-800">{p.name}</h2>
                    <span className={`inline-block mt-1.5 text-xs px-2.5 py-0.5 rounded-full font-medium border ${ROLE_BADGE[p.role ?? 'Employee']}`}>
                      {p.role}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Account Details Grid ── */}
              <div className="p-6 space-y-5">
                <h3 className="font-semibold text-slate-800">Account Information</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <User size={11} /> Full Name
                    </label>
                    <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-medium">
                      {p.name || '—'}
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <Mail size={11} /> Email Address
                    </label>
                    <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-medium break-all">
                      {p.email || '—'}
                    </div>
                  </div>

                  {/* Employee ID */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <Hash size={11} /> Employee ID
                    </label>
                    <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-mono">
                      {p.employeeId || '—'}
                    </div>
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                      <Building2 size={11} /> Department
                    </label>
                    <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-medium">
                      {p.department || '—'}
                    </div>
                  </div>

                  {/* Reporting Manager */}
                  {p.managerName && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                        <User size={11} /> Reporting Manager
                      </label>
                      <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-medium">
                        {p.managerName}
                      </div>
                    </div>
                  )}

                  {/* Manager Employee ID — comes directly from /api/users/profile */}
                  {p.managerName && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                        <Hash size={11} /> Manager Employee ID
                      </label>
                      <div className="px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-800 font-mono">
                        {p.managerEmployeeId || '—'}
                      </div>
                    </div>
                  )}

                </div>

                <p className="text-xs text-slate-400 flex items-center gap-1 pt-1">
                  <Lock size={10} /> Profile information is managed by your administrator. Contact Admin to update your details.
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Security Tab ────────────────────────────────────────────────── */}
      {activeTab === 'security' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <Key size={16} className="text-blue-600" /> Change Password
          </h3>

          <div className="space-y-3">
            {([
              { key: 'current', label: 'Current Password' },
              { key: 'next',    label: 'New Password' },
              { key: 'confirm', label: 'Confirm New Password' },
            ] as { key: keyof typeof passwords; label: string }[]).map(({ key, label }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
                <div className="relative">
                  <input
                    type={showPwd[key] ? 'text' : 'password'}
                    value={passwords[key]}
                    onChange={(e) => setPasswords((prev) => ({ ...prev, [key]: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 pr-10 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPwd[key] ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-700">
              Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.
            </p>
          </div>

          <button
            onClick={handlePasswordUpdate}
            disabled={pwdSubmitting}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {pwdSubmitting
              ? <><Loader2 size={14} className="animate-spin" /> Updating…</>
              : <><Lock size={14} /> Update Password</>
            }
          </button>
        </div>
      )}
    </div>
  );
}
