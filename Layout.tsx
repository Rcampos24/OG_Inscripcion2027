import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  UserPlus,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  X,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { roleLabel } from '@/lib/roles';

export type TabKey = 'attendance' | 'registration' | 'reports' | 'settings';

interface NavItem {
  key: TabKey;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { key: 'attendance', label: 'Asistencia', icon: ClipboardCheck },
  { key: 'registration', label: 'Inscripciones', icon: UserPlus },
  { key: 'reports', label: 'Reportes', icon: BarChart3 },
  { key: 'settings', label: 'Configuración', icon: SettingsIcon, adminOnly: true },
];

const LOGO = '/assets/images/logo-old-green.png';

interface LayoutProps {
  active: TabKey;
  onNavigate: (t: TabKey) => void;
  children: React.ReactNode;
}

export default function Layout({ active, onNavigate, children }: LayoutProps) {
  const { user, logout, refreshUsers } = useAuth();
  const { configured, syncFromSheets, syncing } = useData();
  const [accountOpen, setAccountOpen] = useState(false);

  // Close the account sheet with Escape
  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accountOpen]);

  const fullSync = async () => {
    await Promise.all([syncFromSheets(), refreshUsers()]);
  };

  const go = (t: TabKey) => {
    onNavigate(t);
    setAccountOpen(false);
    window.scrollTo({ top: 0 });
    if (configured) fullSync();
  };

  if (!user) return null;

  const items = NAV.filter((n) => !n.adminOnly || user.role === 'admin');
  const current = items.find((i) => i.key === active) ?? items[0];

  const initials = user.fullName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-slate-50 lg:flex">
      {/* Sidebar — desktop (lg and up) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white print:hidden">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-200">
          <img src={LOGO} alt="Old Green Rugby Club" className="h-9 w-9 object-contain" />
          <div className="leading-tight">
            <p className="font-bold text-sm text-slate-900">Old Green Rugby Club</p>
            <p className="text-[11px] text-slate-500">Panel de gestión</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegación principal">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                onClick={() => go(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={2} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800 truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-500 truncate">{roleLabel(user)}</p>
            </div>
            <button
              onClick={logout}
              className="text-slate-400 hover:text-red-600 transition"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar — sticky, respects the notch */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur pt-safe print:hidden">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <img src={LOGO} alt="Old Green Rugby Club" className="h-8 w-8 shrink-0 object-contain lg:hidden" />
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-slate-900 lg:text-lg">{current.label}</h1>
                <p className="hidden text-xs capitalize text-slate-500 sm:block">
                  {new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {configured ? (
                <button
                  onClick={fullSync}
                  disabled={syncing}
                  className="btn-secondary !px-3 sm:!px-4 sm:!py-2"
                  title="Sincronizar todo con Google Sheets"
                  aria-label="Sincronizar con Google Sheets"
                >
                  <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{syncing ? 'Sincronizando…' : 'Sincronizar'}</span>
                </button>
              ) : (
                <span className="chip bg-amber-100 text-amber-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Datos locales</span>
                  <span className="sm:hidden">Local</span>
                </span>
              )}
              <button
                onClick={() => setAccountOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white lg:hidden"
                aria-label="Abrir cuenta"
                aria-haspopup="dialog"
              >
                {initials}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-28 sm:p-6 sm:pb-28 lg:p-8">
          {children}
        </main>
      </div>

      {/* Bottom tab bar — mobile and tablet */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white pb-safe lg:hidden print:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        aria-label="Navegación principal"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition ${
                isActive ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  isActive ? 'bg-emerald-100' : ''
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 2} />
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account sheet — mobile and tablet */}
      {accountOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Cuenta">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setAccountOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl animate-fade-in sm:left-auto sm:right-4 sm:bottom-4 sm:w-80 sm:rounded-2xl">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                <p className="truncate text-xs text-slate-500">{roleLabel(user)}</p>
              </div>
              <button
                onClick={() => setAccountOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <button onClick={logout} className="btn-secondary w-full">
              <LogOut className="h-4 w-4" /> Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
