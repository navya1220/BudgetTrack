const KEYS = {
  ACCESS: 'bt_access_token',
  REFRESH: 'bt_refresh_token',
};

export const tokenService = {
  getAccessToken: (): string | null => localStorage.getItem(KEYS.ACCESS),
  getRefreshToken: (): string | null => localStorage.getItem(KEYS.REFRESH),
  setTokens: (access: string, refresh: string): void => {
    localStorage.setItem(KEYS.ACCESS, access);
    localStorage.setItem(KEYS.REFRESH, refresh);
  },
  clearTokens: (): void => {
    localStorage.removeItem(KEYS.ACCESS);
    localStorage.removeItem(KEYS.REFRESH);
  },
  hasTokens: (): boolean => !!localStorage.getItem(KEYS.ACCESS),
};
