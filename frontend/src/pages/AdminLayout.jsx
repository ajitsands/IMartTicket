import React, { useCallback, useState } from 'react';
import {
  Building2,
  CopyCheck,
  ExternalLink,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Plane,
  Settings,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import Toast from '../components/Toast';
import FooterCredit from '../components/FooterCredit';
import AdminDashboard from './admin/AdminDashboard';
import AdminFares from './admin/AdminFares';
import AdminDuplicates from './admin/AdminDuplicates';
import AdminVendors from './admin/AdminVendors';
import AdminSectors from './admin/AdminSectors';
import AdminAirlines from './admin/AdminAirlines';
import AdminSettings from './admin/AdminSettings';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fares', label: 'Flight Prices', icon: Ticket },
  { id: 'duplicates', label: 'Find Duplicates', icon: CopyCheck },
  { id: 'vendors', label: 'Vendors & Margins', icon: Building2 },
  { id: 'sectors', label: 'Sectors', icon: Globe },
  { id: 'airlines', label: 'Airlines', icon: Plane },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ onViewPublic }) {
  const { admin, logout } = useAuth();
  const [tab, setTab] = useState('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [openAddSignal, setOpenAddSignal] = useState(0);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const handleNavigate = (id) => {
    setTab(id);
    setDrawerOpen(false);
  };

  const handleQuickAddFare = () => {
    setTab('fares');
    setDrawerOpen(false);
    setOpenAddSignal((n) => n + 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/logo.png"
            alt="iMart Logo"
            className="h-9 w-9 rounded-xl object-cover shadow-sm ring-1 ring-amber-400/40"
          />
          <div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              <span className="text-rose-600">i</span>Mart Admin
            </div>
            <div className="text-[11px] text-slate-400">Flight Pricing Panel</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={onViewPublic}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Public Link</span>
          </button>

          <div className="flex items-center justify-between gap-2 px-2 pt-1">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {admin?.name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">{admin?.email}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <img src="/logo.png" alt="iMart Logo" className="h-7 w-7 rounded-lg object-cover" />
                <span className="text-sm font-extrabold">
                  <span className="text-rose-600">i</span>Mart Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={onViewPublic}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Public Link</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 px-3 py-2 text-xs font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {navItems.find((i) => i.id === tab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onViewPublic}
              className="md:hidden inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {tab === 'dashboard' && (
            <AdminDashboard onNavigate={handleNavigate} onAddFare={handleQuickAddFare} />
          )}
          {tab === 'fares' && (
            <AdminFares
              showToast={showToast}
              openAddSignal={openAddSignal}
              onFindDuplicates={() => handleNavigate('duplicates')}
            />
          )}
          {tab === 'duplicates' && <AdminDuplicates showToast={showToast} />}
          {tab === 'vendors' && <AdminVendors showToast={showToast} />}
          {tab === 'sectors' && <AdminSectors showToast={showToast} />}
          {tab === 'airlines' && <AdminAirlines showToast={showToast} />}
          {tab === 'settings' && <AdminSettings showToast={showToast} />}
        </main>
        <FooterCredit showBrandLine={false} />
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
