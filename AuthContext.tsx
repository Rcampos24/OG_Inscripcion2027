import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { mockUsers } from '../data/mockData';
import {
  UNAUTHORIZED_EVENT,
  callAppsScript,
  isConfigured,
  loadSettings,
  setAuthToken,
} from '../data/appsScript';
import { normalizeCategory } from '@/lib/category';

interface FetchResult {
  ok: boolean;
  count: number;
  error?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  users: User[];
  usersSource: 'sheets' | 'local';
  usersError: string | null;
  refreshUsers: () => Promise<FetchResult>;
}

interface Session {
  user: User;
  token: string;
  expiresAt: number;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_KEY = 'cds_session';
const SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 h (igual que el token del servidor)
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;
const GENERIC_LOGIN_ERROR = 'Usuario o contraseña incorrectos';

/** Nunca conserva contraseñas ni hashes en memoria del cliente. */
function sanitizeUser(u: User): User {
  const rest = { ...u } as User & { passwordHash?: string; salt?: string };
  delete rest.password;
  delete rest.passwordHash;
  delete rest.salt;
  return rest;
}

function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.user || !s.token || s.expiresAt < Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // En producción no se precargan cuentas locales
  const [users, setUsers] = useState<User[]>(import.meta.env.DEV ? mockUsers : []);
  const [usersSource, setUsersSource] = useState<'sheets' | 'local'>('local');
  const [usersError, setUsersError] = useState<string | null>(null);
  const attempts = useRef({ count: 0, lockedUntil: 0 });

  const logout = useCallback(() => {
    setUser(null);
    setAuthToken(null);
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('cds_auth_user'); // limpia sesiones antiguas (versión insegura)
  }, []);

  const fetchUsers = useCallback(async (): Promise<FetchResult> => {
    const settings = loadSettings();
    if (!isConfigured(settings)) {
      setUsersSource('local');
      return { ok: false, count: 0, error: 'Apps Script no configurado' };
    }
    try {
      const res = await callAppsScript<{ users?: User[] }>(settings, 'readUsers');
      if (res.users && res.users.length) {
        setUsers(
          res.users.map((u) => {
            const clean = sanitizeUser(u);
            return clean.category ? { ...clean, category: normalizeCategory(clean.category) } : clean;
          })
        );
        setUsersSource('sheets');
        setUsersError(null);
        return { ok: true, count: res.users.length };
      }
      setUsersSource('local');
      setUsersError('La hoja "Users" está vacía o no tiene filas');
      return { ok: false, count: 0, error: 'Hoja Users vacía' };
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al leer cuentas';
      setUsersSource('local');
      setUsersError(msg);
      return { ok: false, count: 0, error: msg };
    }
  }, []);

  // Restaurar sesión (sessionStorage: se borra al cerrar la pestaña) y cerrar si el servidor la rechaza
  useEffect(() => {
    const s = readSession();
    if (s) {
      setAuthToken(s.token);
      setUser(s.user);
    }
    localStorage.removeItem('cds_auth_user'); // sesiones antiguas con contraseña en claro
    setLoading(false);

    const onUnauthorized = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [logout]);

  // Expiración automática de la sesión
  useEffect(() => {
    if (!user) return;
    const s = readSession();
    if (!s) return;
    const t = setTimeout(logout, Math.max(0, s.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [user, logout]);

  // Las cuentas solo se cargan con sesión iniciada y solo las puede pedir un admin
  useEffect(() => {
    if (user?.role === 'admin') fetchUsers().catch(() => {});
  }, [user, fetchUsers]);

  const login = useCallback<AuthContextValue['login']>(async (identifier, password) => {
    const now = Date.now();
    if (attempts.current.lockedUntil > now) {
      const secs = Math.ceil((attempts.current.lockedUntil - now) / 1000);
      return { ok: false, error: `Demasiados intentos. Espera ${secs} s e inténtalo de nuevo.` };
    }
    const id = identifier.trim().toLowerCase().slice(0, 120);
    if (!id || !password || password.length > 200) return { ok: false, error: GENERIC_LOGIN_ERROR };

    const fail = () => {
      attempts.current.count += 1;
      if (attempts.current.count >= MAX_ATTEMPTS) {
        attempts.current = { count: 0, lockedUntil: Date.now() + LOCK_MS };
      }
      return { ok: false, error: GENERIC_LOGIN_ERROR };
    };
    const succeed = (u: User, token: string) => {
      attempts.current = { count: 0, lockedUntil: 0 };
      const safe = sanitizeUser(u);
      const category = safe.category ? normalizeCategory(safe.category) : safe.category;
      const finalUser = { ...safe, category } as User;
      setAuthToken(token);
      setUser(finalUser);
      const session: Session = { user: finalUser, token, expiresAt: Date.now() + SESSION_TTL_MS };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true as const };
    };

    const settings = loadSettings();
    if (isConfigured(settings)) {
      try {
        // La contraseña se valida en el servidor; nunca se descarga la lista de cuentas
        const res = await callAppsScript<{ user: User; token: string }>(settings, 'login', {
          identifier: id,
          password,
        });
        if (!res?.user || !res.token) return fail();
        return succeed(res.user, res.token);
      } catch (e) {
        const msg = e instanceof Error ? e.message : '';
        if (/contactar|espera|Tiempo|inválida|vacío/i.test(msg)) return { ok: false, error: msg };
        return fail();
      }
    }

    // Modo local: solo en desarrollo, con cuentas de prueba
    if (import.meta.env.DEV) {
      const found = mockUsers.find((u) => u.username.toLowerCase() === id || u.email?.toLowerCase() === id);
      if (found && found.password && found.password === password) return succeed(found, 'dev-local-token');
      return fail();
    }
    return { ok: false, error: 'El servidor no está configurado. Contacta al administrador.' };
  }, []);

  const refreshUsers = useCallback(async () => {
    if (user?.role !== 'admin') return { ok: false, count: 0, error: 'Sin permiso' };
    return fetchUsers();
  }, [fetchUsers, user]);

  const value = useMemo(
    () => ({ user, loading, login, logout, users, usersSource, usersError, refreshUsers }),
    [user, loading, login, logout, users, usersSource, usersError, refreshUsers]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
