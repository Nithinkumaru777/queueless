import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import socketService from '../services/socket';

const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'staff') return '/staff';
  return '/patient';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function verifySession() {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!savedToken) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const { user: verifiedUser } = await api.getMe();
        if (mounted) {
          setUser(verifiedUser);
          setToken(savedToken);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(verifiedUser));
          socketService.join(`user:${verifiedUser._id}`);
        }
      } catch {
        if (mounted) clearSession();
      } finally {
        if (mounted) setLoading(false);
      }
    }

    verifySession();

    const handleUnauthorized = () => {
      clearSession();
    };
    window.addEventListener('queueless:unauthorized', handleUnauthorized);
    return () => {
      mounted = false;
      window.removeEventListener('queueless:unauthorized', handleUnauthorized);
    };
  }, [clearSession]);

  const login = useCallback(async (credentials) => {
    const res = await api.login(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    socketService.join(`user:${res.user._id}`);
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api.register(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    socketService.join(`user:${res.user._id}`);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    if (user?._id) {
      socketService.leave(`user:${user._id}`);
    }
    clearSession();
  }, [user, clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
