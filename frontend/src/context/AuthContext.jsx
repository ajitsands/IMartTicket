import React, { createContext, useContext, useEffect, useState } from 'react';
import { adminApi, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    adminApi
      .me()
      .then((res) => setAdmin(res.data.admin))
      .catch(() => {
        setStoredToken('');
        setAdmin(null);
      })
      .finally(() => setChecking(false));
  }, []);

  const login = async (email, password) => {
    const res = await adminApi.login(email, password);
    setStoredToken(res.data.token);
    setAdmin(res.data.admin);
    return res.data.admin;
  };

  const logout = () => {
    setStoredToken('');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, checking, login, logout, isAuthenticated: !!admin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
