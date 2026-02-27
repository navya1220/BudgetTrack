import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { User, UserRole } from '../types';
import { apiLogin, apiLogout, apiGetProfile } from '../services/apiService';
import { tokenService } from '../services/tokenService';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  login:  (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => void; // kept for UI compat – no-op in production
  setCurrentUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function mapLoginUser(u: any): User {
  return {
    id:          String(u.id),
    employeeId:  u.employeeId,
    name:        `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim(),
    email:       u.email,
    role:        u.roleName as UserRole,
    department:  u.departmentName ?? '',
    managerId:   u.managerID  != null ? String(u.managerID)  : undefined,
    managerName: u.managerName ?? undefined,
    createdAt:   u.createdDate ?? new Date().toISOString(),
    status:      'Active',
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Restore session from stored tokens on mount
  useEffect(() => {
    if (!tokenService.hasTokens()) {
      setAuthLoading(false);
      return;
    }
    apiGetProfile()
      .then((user) => setCurrentUser(user))
      .catch(() => tokenService.clearTokens())
      .finally(() => setAuthLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      // Clear any stale tokens before attempting login
      tokenService.clearTokens();

      const data = await apiLogin(email, password);

      // Robustly extract access + refresh tokens from various response shapes:
      //   { token: { accessToken, refreshToken } }   ← preferred
      //   { token: "string" }                         ← plain JWT
      //   { accessToken, refreshToken }               ← flat
      const accessToken =
        data.token?.accessToken ??
        (typeof data.token === 'string' ? data.token : null) ??
        data.accessToken ??
        null;

      const refreshToken =
        data.token?.refreshToken ??
        data.refreshToken ??
        '';

      if (accessToken) {
        tokenService.setTokens(accessToken, refreshToken);
        // User may live at data.user, data.data.user, or data.data
        const raw = data.user ?? data.data?.user ?? data.data ?? data;
        setCurrentUser(mapLoginUser(raw));
        return { success: true };
      }

      return { success: false, error: data.message || 'Login failed.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Login failed.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try { await apiLogout(); } catch {/* ignore API error */}
    tokenService.clearTokens();
    setCurrentUser(null);
  }, []);

  const switchRole = useCallback((_role: UserRole) => {
    // no-op in production build
  }, []);

  return (
    <AuthContext.Provider
      value={{ currentUser, isAuthenticated: !!currentUser, authLoading, login, logout, switchRole, setCurrentUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}