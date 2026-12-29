import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PublicFaresPage from './pages/PublicFaresPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLayout from './pages/AdminLayout';

function AppRouter() {
  const { isAuthenticated, checking } = useAuth();
  const [route, setRoute] = useState(() =>
    window.location.pathname.startsWith('/admin') || window.location.hash === '#/admin'
      ? 'admin'
      : 'public'
  );

  useEffect(() => {
    const syncRoute = () => {
      if (window.location.pathname.startsWith('/admin') || window.location.hash === '#/admin') {
        setRoute('admin');
      } else {
        setRoute('public');
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigate = (target) => {
    const url = target === 'admin' ? '/admin' : '/';
    window.history.pushState({}, '', url);
    setRoute(target);
  };

  if (route === 'public') {
    return <PublicFaresPage />;
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm font-semibold text-slate-500">
        Loading admin panel...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginPage onBackPublic={() => navigate('public')} />;
  }

  return <AdminLayout onViewPublic={() => navigate('public')} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ThemeProvider>
  );
}
