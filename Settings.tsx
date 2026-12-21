import { useState } from 'react';
import {
  Settings as SettingsIcon,
  Link2,
  Sheet,
  Plug,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Database,
  RefreshCw,
  Users,
  ClipboardCheck,
  UserPlus,
  XCircle,
  CloudOff,
  Cloud,
  Sparkles,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { callAppsScript, isSecureUrl, isValidAppsScriptUrl } from '../data/appsScript';

export default function Settings() {
  const { settings, updateSettings, configured, testSync } = useData();
  const { users, usersSource, usersError, refreshUsers } = useAuth();
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    players: number;
    attendance: number;
    registrations: number;
    error?: string;
  } | null>(null);
  const [usersMsg, setUsersMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAppsScriptUrl(form.appsScriptUrl.trim())) {
      setFormError('La URL de Apps Script debe usar HTTPS y pertenecer a script.google.com');
      return;
    }
    if (form.externalApiUrl.trim() && !isSecureUrl(form.externalApiUrl.trim())) {
      setFormError('La URL de la API externa debe usar HTTPS');
      return;
    }
    setFormError(null);
    updateSettings({
      appsScriptUrl: form.appsScriptUrl.trim(),
      sheetId: form.sheetId.trim(),
      externalApiUrl: form.externalApiUrl.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    const res = await refreshUsers();
    if (res.ok) {
      setUsersMsg({ ok: true, text: `${res.count} cuentas cargadas desde Google Sheets` });
    } else {
      setUsersMsg({ ok: false, text: res.error ?? 'No se pudieron cargar las cuentas' });
    }
    setTimeout(() => setUsersMsg(null), 5000);
  };

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testSync();
    setTestResult(result);
    if (result.ok) await refreshUsers();
    setTesting(false);
  };

  const reloadAccounts = async () => {
    setUsersMsg(null);
    const res = await refreshUsers();
    if (res.ok) {
      setUsersMsg({ ok: true, text: `${res.count} cuentas cargadas desde Google Sheets` });
    } else {
      setUsersMsg({ ok: false, text: res.error ?? 'No se pudieron cargar las cuentas' });
    }
    setTimeout(() => setUsersMsg(null), 5000);
  };

  const runSeed = async () => {
    setSeeding(true);
    setSeedResult(null);
    try {
      const res = await callAppsScript<{ users: number; players: number; attendance: number; registrations: number }>(settings, 'seedSample');
      setSeedResult({ ok: true, text: `Datos de ejemplo creados: ${res.users} cuentas, ${res.players} jugadores, ${res.attendance} asistencias, ${res.registrations} inscripciones` });
      await refreshUsers();
      await testSync();
    } catch (e) {
      setSeedResult({ ok: false, text: e instanceof Error ? e.message : 'Error al crear datos de ejemplo' });
    }
    setSeeding(false);
    setTimeout(() => setSeedResult(null), 8000);
  };

  const professors = users.filter((u) => u.role === 'professor' || (u.role !== 'admin' && u.role));
  const admin = users.find((u) => u.role === 'admin');

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in max-w-4xl">
      {/* Connection status */}
      <div className={`card p-4 flex items-center gap-3 ${configured ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/40'}`}>
        {configured ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-amber-600" />
        )}
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-900">
            {configured ? 'Google Sheets conectado' : 'Sin conexión — usando datos locales'}
          </p>
          <p className="text-xs text-slate-500">
            {configured ? 'Las escrituras se envían a Apps Script.' : 'Configura la URL de Apps Script y el Sheet ID para sincronizar.'}
          </p>
        </div>
      </div>

      {/* Apps Script config */}
      <form onSubmit={save} className="card p-4 sm:p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Integración con Google Apps Script</h2>
            <p className="text-xs text-slate-500">Configura el webhook y el Sheet ID.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">URL del Web App de Apps Script</label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                placeholder="https://script.google.com/macros/s/AKfycb…/exec"
                value={form.appsScriptUrl}
                onChange={(e) => set('appsScriptUrl', e.target.value)}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Despliega tu proyecto de Apps Script como <strong>Web App</strong> y pega la URL aquí.
            </p>
          </div>

          <div>
            <label className="label">Sheet ID</label>
            <div className="relative">
              <Sheet className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                placeholder="1ABC…xyz"
                value={form.sheetId}
                onChange={(e) => set('sheetId', e.target.value)}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Lo encuentras en la URL de tu Google Sheet: <code className="break-all text-slate-700">docs.google.com/spreadsheets/d/<strong>SHEET_ID</strong>/edit</code>
            </p>
          </div>

          <div>
            <label className="label">URL de API externa (inscripciones)</label>
            <div className="relative">
              <Plug className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                placeholder="https://api.ejemplo.cl/players (opcional)"
                value={form.externalApiUrl}
                onChange={(e) => set('externalApiUrl', e.target.value)}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">Se invoca con POST al inscribir un jugador nuevo (envío dual).</p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <button type="submit" className="btn-primary w-full sm:w-auto">
              <Save className="h-4 w-4" /> Guardar y cargar cuentas
            </button>
            {saved && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 animate-fade-in">
                <CheckCircle2 className="h-4 w-4" /> Guardado
              </span>
            )}
          </div>
        </div>
      </form>

      {/* Sync test panel */}
      {configured && (
        <div className="card p-4 sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-slate-900">Prueba de sincronización</h2>
              <p className="text-xs text-slate-500">Verifica que los datos se carguen correctamente desde Google Sheets.</p>
            </div>
            <button
              onClick={runTest}
              disabled={testing}
              className="btn-primary w-full sm:w-auto"
            >
              <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'Probando...' : 'Probar sincronización'}
            </button>
          </div>

          {testResult && !testResult.ok && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 flex items-start gap-3 animate-fade-in">
              <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-rose-900">Error de sincronización</p>
                <p className="text-xs text-rose-700 mt-0.5">{testResult.error}</p>
              </div>
            </div>
          )}

          {testResult && testResult.ok && (
            <div className="space-y-3 animate-fade-in">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <p className="text-sm font-semibold text-emerald-900">
                  Sincronización exitosa — datos cargados desde Google Sheets
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">{testResult.players}</p>
                    <p className="text-xs text-slate-500">Jugadores</p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">{testResult.attendance}</p>
                    <p className="text-xs text-slate-500">Registros de asistencia</p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">{testResult.registrations}</p>
                    <p className="text-xs text-slate-500">Inscripciones</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!testResult && !testing && (
            <p className="text-sm text-slate-500">
              Presiona <strong>“Probar sincronización”</strong> para verificar la conexión y ver cuántos registros se cargan desde tu Google Sheet.
            </p>
          )}
        </div>
      )}

      {/* Seed sample data (solo desarrollo: borra las hojas) */}
      {import.meta.env.DEV && configured && (
        <div className="card p-4 sm:p-5 lg:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-slate-900">Crear datos de ejemplo</h2>
              <p className="text-xs text-slate-500">Llena tu Google Sheet con cuentas, jugadores, asistencias e inscripciones de prueba.</p>
            </div>
            <button
              onClick={runSeed}
              disabled={seeding}
              className="btn-primary w-full sm:w-auto"
            >
              <Sparkles className={`h-4 w-4 ${seeding ? 'animate-spin' : ''}`} />
              {seeding ? 'Creando...' : 'Crear datos ejemplo'}
            </button>
          </div>

          {seedResult && (
            <div className={`rounded-xl border p-4 flex items-start gap-3 animate-fade-in ${
              seedResult.ok ? 'border-emerald-200 bg-emerald-50/60' : 'border-rose-200 bg-rose-50/60'
            }`}>
              {seedResult.ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" /> : <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />}
              <div>
                <p className={`text-sm font-semibold ${seedResult.ok ? 'text-emerald-900' : 'text-rose-900'}`}>
                  {seedResult.ok ? 'Datos de ejemplo creados' : 'Error'}
                </p>
                <p className={`text-xs mt-0.5 ${seedResult.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{seedResult.text}</p>
              </div>
            </div>
          )}

          {!seedResult && !seeding && (
            <p className="text-sm text-slate-500">
              Esto <strong>borrará y reemplazará</strong> el contenido actual de las pestañas Users, Players, Attendance y Registrations con datos de ejemplo (1 admin, 14 profesores, 140 jugadores, ~14 semanas de asistencia y 2 inscripciones).
            </p>
          )}
        </div>
      )}

      {/* Sheet structure guide */}
      <div className="card p-4 sm:p-5 lg:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Estructura de hojas esperada</h2>
            <p className="text-xs text-slate-500">Tu Google Sheet debe tener estas pestañas.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { name: 'Users', cols: 'ID, Username, PasswordHash, Salt, Role, FullName, Email, Category' },
            { name: 'Players', cols: 'ID, FullName, RUT, Category, EmergencyContact, MedicalNotes' },
            { name: 'Attendance', cols: 'Date, Category, PlayerID, ProfessorID, Status' },
            { name: 'Registrations', cols: 'Timestamp, FullName, RUT, BirthDate, Category, ExternalApiStatus' },
          ].map((t) => (
            <div key={t.name} className="rounded-xl border border-slate-200 p-3">
              <p className="text-sm font-semibold text-slate-900">{t.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{t.cols}</p>
            </div>
          ))}
        </div>
        <a
          href="https://script.google.com/home"
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
        >
          Abrir Google Apps Script <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Accounts overview */}
      <div className="card p-4 sm:p-5 lg:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-slate-900">Cuentas configuradas</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-500">
                {professors.length} profesores{admin ? ' · 1 administrador' : ''} · {users.filter((u) => u.category).length} categorías asignadas
              </p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                usersSource === 'sheets'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}>
                {usersSource === 'sheets' ? <Cloud className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
                {usersSource === 'sheets' ? 'Desde Sheets' : 'Datos locales'}
              </span>
            </div>
          </div>
          <button
            onClick={reloadAccounts}
            disabled={!configured}
            className="btn-secondary w-full sm:w-auto"
            title={configured ? 'Recargar cuentas desde Google Sheets' : 'Configura Apps Script primero'}
          >
            <RefreshCw className="h-4 w-4" /> Recargar cuentas
          </button>
        </div>

        {usersError && usersSource === 'local' && configured && (
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-900">No se pudieron cargar las cuentas desde Sheets</p>
              <p className="text-xs text-amber-700 mt-0.5">{usersError}</p>
            </div>
          </div>
        )}

        {usersMsg && (
          <div className={`mb-3 rounded-xl border p-3 flex items-start gap-2 animate-fade-in ${
            usersMsg.ok ? 'border-emerald-200 bg-emerald-50/60' : 'border-rose-200 bg-rose-50/60'
          }`}>
            {usersMsg.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />}
            <p className={`text-xs font-semibold ${usersMsg.ok ? 'text-emerald-900' : 'text-rose-900'}`}>{usersMsg.text}</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {admin && (
            <div className="flex items-center justify-between rounded-xl border border-slate-300 px-3 py-2 bg-slate-50/50">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{admin.fullName}</p>
                <p className="text-xs text-slate-500">{admin.username}</p>
              </div>
              <span className="chip bg-slate-200 text-slate-700 shrink-0">admin</span>
            </div>
          )}
          {professors.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{p.fullName}</p>
                <p className="text-xs text-slate-500">{p.username}</p>
              </div>
              <span className="chip bg-sky-100 text-sky-700 shrink-0">{p.role === 'manager' ? 'Manager' : (p.category ?? '—')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
