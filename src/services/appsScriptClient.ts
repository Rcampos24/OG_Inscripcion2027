export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  resultado?: T;
  existe?: boolean;
  error?: string;
  code?: string;
}

export interface LoginResult {
  token: string;
  role?: string;
  user?: string;
  expiresAt?: string;
}

const SESSION_TOKEN_KEY = "og_2027_session_token";

function getAppsScriptUrl(): string {
  const url = import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined;
  if (!url || !url.trim()) {
    throw new Error("Falta configurar VITE_APPS_SCRIPT_URL en el entorno.");
  }
  return url.trim();
}

export function getSessionToken(): string {
  return localStorage.getItem(SESSION_TOKEN_KEY) || "";
}

export function setSessionToken(token: string): void {
  if (token) {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(SESSION_TOKEN_KEY);
  }
}

async function postAction<T>(
  action: string,
  payload: Record<string, unknown> = {},
  requiresAuth = false
): Promise<ApiResponse<T>> {
  const url = getAppsScriptUrl();
  const body: Record<string, unknown> = {
    action,
    ...payload
  };

  if (requiresAuth) {
    const token = getSessionToken();
    if (!token) {
      return { ok: false, error: "Sesión no iniciada.", code: "NO_SESSION" };
    }
    body.token = token;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body)
  });

  const json = (await res.json()) as ApiResponse<T>;
  return json;
}

export async function loginUsuario(usuario: string, password: string): Promise<ApiResponse<LoginResult>> {
  const res = await postAction<LoginResult>("login", {
    data: { usuario, password }
  });
  const token = res.data?.token;
  if (res.ok && token) {
    setSessionToken(token);
  }
  return res;
}

export async function obtenerTarifas2027() {
  return postAction<Record<string, unknown>>("obtenerTarifas2027");
}

export async function verificarRutExistente(rut: string) {
  return postAction<boolean>("verificarRutExistente", { rut });
}

export async function registrarInscripcion(datos: Record<string, unknown>) {
  return postAction<Record<string, unknown>>("registrarInscripcion", { datos });
}

export async function ejecutarAccionProtegida<T>(
  action: string,
  data: Record<string, unknown> = {}
) {
  return postAction<T>(action, { data }, true);
}
