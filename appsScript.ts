import type { Settings } from '../types';

const SETTINGS_KEY = 'cds_settings';
const DATA_KEY = 'cds_local_data';

// La configuración se toma de variables de entorno (.env), no del código fuente.
export const DEFAULT_SETTINGS: Settings = {
  appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL ?? '',
  sheetId: import.meta.env.VITE_SHEET_ID ?? '',
  externalApiUrl: '',
};

/** Hosts permitidos para el Web App de Apps Script. */
const APPS_SCRIPT_HOSTS = ['script.google.com'];

export function isSecureUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Solo HTTPS y solo dominios oficiales de Google Apps Script. */
export function isValidAppsScriptUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && APPS_SCRIPT_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
}

const isValidSheetId = (v: string) => /^[A-Za-z0-9_-]{20,100}$/.test(v);

// ---- Sesión (token emitido por el servidor) ----
let authToken: string | null = null;
export const setAuthToken = (t: string | null) => {
  authToken = t;
};
export const UNAUTHORIZED_EVENT = 'cds:unauthorized';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as Partial<Settings>;
      // Ignora valores guardados que no sean seguros (HTTPS + dominio permitido)
      return {
        appsScriptUrl: isValidAppsScriptUrl(stored.appsScriptUrl ?? '')
          ? (stored.appsScriptUrl as string)
          : DEFAULT_SETTINGS.appsScriptUrl,
        sheetId: isValidSheetId(stored.sheetId ?? '') ? (stored.sheetId as string) : DEFAULT_SETTINGS.sheetId,
        externalApiUrl: isSecureUrl(stored.externalApiUrl ?? '') ? (stored.externalApiUrl as string) : '',
      };
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function isConfigured(s: Settings): boolean {
  return Boolean(isValidAppsScriptUrl(s.appsScriptUrl) && s.sheetId);
}

/**
 * Llama al Web App de Google Apps Script (siempre por HTTPS).
 * Adjunta el token de sesión; el servidor debe validarlo en cada acción.
 */
export async function callAppsScript<T = unknown>(
  settings: Settings,
  action: string,
  payload?: Record<string, unknown>,
  method: 'GET' | 'POST' = 'POST'
): Promise<T> {
  if (!isConfigured(settings)) {
    throw new Error('Apps Script no configurado');
  }
  const url = settings.appsScriptUrl;
  const body = JSON.stringify({
    action,
    sheetId: settings.sheetId,
    token: authToken,
    data: payload,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  let text: string;
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: method === 'POST' ? body : undefined,
      redirect: 'follow',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    text = await res.text();
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al contactar el servidor');
    }
    throw new Error('No se pudo contactar el servidor');
  } finally {
    clearTimeout(timer);
  }

  if (!text) throw new Error('El servidor respondió vacío');
  let json: { ok: boolean; data?: T; error?: string; code?: string };
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Respuesta inválida del servidor');
  }
  if (!json.ok) {
    if (json.code === 'unauthorized') {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new Error(json.error || 'El servidor devolvió un error');
  }
  return json.data as T;
}

/** Llamada a API externa (solo HTTPS). */
export async function callExternalApi(
  settings: Settings,
  data: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  if (!settings.externalApiUrl) {
    return { ok: false, error: 'URL externa no configurada' };
  }
  if (!isSecureUrl(settings.externalApiUrl)) {
    return { ok: false, error: 'La URL externa debe usar HTTPS' };
  }
  try {
    const res = await fetch(settings.externalApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error de red' };
  }
}

export const localDataKey = DATA_KEY;
