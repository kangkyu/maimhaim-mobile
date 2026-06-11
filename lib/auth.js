import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiGet, apiPost, loadToken, setToken, clearToken, getToken } from './api';

// App-wide auth state. Replaces the web app's per-component `apiGet('/user/me')` + localStorage
// dance with a single context: the token is hydrated from AsyncStorage once at startup, `me` is
// the resolved /user/me payload (null when logged out), and screens gate on it.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false); // token hydrated + first /user/me resolved
  const [me, setMe] = useState(null);

  const refresh = useCallback(async () => {
    if (!getToken()) { setMe(null); return null; }
    try {
      const d = await apiGet('/user/me');
      const next = d && d.authenticated ? d : null;
      setMe(next);
      return next;
    } catch {
      setMe(null);
      return null;
    }
  }, []);

  useEffect(() => {
    (async () => {
      await loadToken();
      await refresh();
      setReady(true);
    })();
  }, [refresh]);

  // Regular user login (email/pw) or admin login (id/pw via /dev-login). Returns { ok, error }.
  const login = useCallback(async (path, body) => {
    const r = await apiPost(path, body);
    if (r.ok && r.data?.success && r.data.access_token) {
      await setToken(r.data.access_token);
      await refresh();
      return { ok: true };
    }
    return { ok: false, error: r.data?.error || `로그인 실패 (${r.status})` };
  }, [refresh]);

  const logout = useCallback(async () => {
    await clearToken();
    setMe(null);
  }, []);

  const value = { ready, me, isAdmin: me?.tier === 'admin', refresh, login, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
