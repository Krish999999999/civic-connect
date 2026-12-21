import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('civicconnect_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('civicconnect_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('civicconnect_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('civicconnect_token');
    localStorage.removeItem('civicconnect_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('civicconnect_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await authApi.profile();
      const freshUser = res.data.data.user;
      setUser(freshUser);
      localStorage.setItem('civicconnect_user', JSON.stringify(freshUser));
      return freshUser;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('civicconnect:unauthorized', handler);
    return () => window.removeEventListener('civicconnect:unauthorized', handler);
  }, [logout]);

  const persistAuth = (newToken, newUser) => {
    localStorage.setItem('civicconnect_token', newToken);
    localStorage.setItem('civicconnect_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { token: newToken, user: newUser } = res.data.data;
    persistAuth(newToken, newUser);
    return newUser;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const { token: newToken, user: newUser } = res.data.data;
    persistAuth(newToken, newUser);
    return newUser;
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('civicconnect_user', JSON.stringify(updatedUser));
  };

  const getHomePathForRole = (role) => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'business_owner') return '/business/dashboard';
    return '/citizen/dashboard';
  };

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
        refreshProfile,
        updateUserState,
        getHomePathForRole,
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
