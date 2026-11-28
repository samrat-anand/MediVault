import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BackendStatusPill } from '@/components/BackendStatus';
import { useAuth } from '@/hooks/useAuth';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { env } from '@/utils/env';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Medical Records', to: '/records', icon: FileText },
  { label: 'Health Timeline', to: '/timeline', icon: Activity },
  { label: 'Appointments', to: '/appointments', icon: CalendarDays },
  { label: 'Reminders', to: '/reminders', icon: Bell },
];

const ACCOUNT_NAV: NavItem[] = [
  { label: 'Profile', to: '/profile', icon: UserCircle },
  { label: 'Settings', to: '/settings', icon: Settings },
];

const ALL_NAV = [...PRIMARY_NAV, ...ACCOUNT_NAV];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const health = useBackendHealth();
  const { user, logout } = useAuth();

  const currentNav = ALL_NAV.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to),
  );
  const currentTitle = currentNav?.label ?? 'MediVault AI';

  const closeSidebar = () => setSidebarOpen(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderNavGroup = (heading: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {heading}
      </p>
      <nav className="space-y-1" aria-label={heading}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-navy-800 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-navy-800/60 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-accent-500" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/40 backdrop-blur-[1px] lg:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-navy-900 text-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <NavLink
            to="/"
            onClick={closeSidebar}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 ring-1 ring-white/15">
              <ShieldCheck className="h-5 w-5 text-accent-500" />
            </div>
            <div>
              <span className="block text-sm font-semibold tracking-tight text-white">
                {env.appName}
              </span>
              <span className="block text-[11px] text-slate-400">
                Patient Health Vault
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={closeSidebar}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {renderNavGroup('Workspace', PRIMARY_NAV)}
          {renderNavGroup('Account', ACCOUNT_NAV)}
        </div>

        <div className="space-y-3 border-t border-white/10 p-4">
          {user && (
            <div className="rounded-lg bg-navy-950/60 px-3 py-2.5 ring-1 ring-white/10">
              <p className="truncate text-xs font-semibold text-white">
                {user.full_name}
              </p>
              <p className="truncate text-[11px] text-slate-400">{user.email}</p>
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-white/15 bg-navy-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-navy-700 hover:text-white disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isLoggingOut ? 'Signing out...' : 'Log out'}</span>
              </button>
            </div>
          )}

          <p className="px-1 text-[11px] text-slate-400">{env.stageLabel}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-ink-muted">MediVault AI</p>
              <p className="text-sm font-semibold text-ink">{currentTitle}</p>
            </div>
          </div>

          <BackendStatusPill health={health} onRefresh={health.refresh} />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet context={{ health }} />
        </main>
      </div>
    </div>
  );
}
