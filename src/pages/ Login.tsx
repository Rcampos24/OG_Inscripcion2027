import { useState } from 'react';
import { Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await login(identifier, password);
    setBusy(false);
    if (!res.ok) setError(res.error ?? 'Error');
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="relative bg-slate-900 text-white overflow-hidden flex flex-col justify-between gap-6 px-5 pb-6 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-8 sm:pb-8 lg:w-1/2 lg:p-12">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 20%, #22c55e 0, transparent 40%), radial-gradient(circle at 80% 60%, #0ea5e9 0, transparent 40%)',
        }} />
        <div className="relative flex items-center gap-3">
          <img src="/assets/images/logo-old-green.png" alt="Old Green Rugby Club" className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
          <div>
            <p className="font-bold text-lg leading-tight">Old Green RC</p>
            <p className="text-xs text-slate-400">Gestión & Asistencia v1</p>
          </div>
        </div>

        <div className="relative lg:my-0">
          <h1 className="text-xl font-extrabold leading-tight sm:text-2xl lg:mb-4 lg:text-4xl">
            Administración Deportiva 2027
          </h1>
          <p className="hidden text-slate-300 text-sm lg:block lg:text-base max-w-md leading-relaxed">
            Control de asistencia, inscripciones y reportes.
          </p>
          <div className="mt-8 hidden grid-cols-3 gap-3 max-w-md lg:grid">
            {['Asistencia', 'Inscripciones', 'Reportes'].map((t) => (
              <div key={t} className="rounded-xl bg-white/5 border border-white/10 px-3 py-3 text-center">
                <p className="text-xs font-semibold text-slate-200">{t}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative hidden text-xs text-slate-500 lg:block">© {new Date().getFullYear()} Old Green RC</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-start justify-center bg-slate-50 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-8 sm:p-8 lg:w-1/2 lg:flex-none lg:items-center">
        <div className="w-full max-w-sm animate-fade-in">
          <h2 className="text-2xl font-bold text-slate-900 mb-1">Iniciar sesión</h2>
          <p className="text-sm text-slate-500 mb-6">Ingresa tus credenciales para continuar.</p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="id">Usuario o email</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="id"
                  className="input pl-10"
                  placeholder="usuario o correo"
                  maxLength={120}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="pw">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="pw"
                  type="password"
                  className="input pl-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  maxLength={200}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? 'Verificando…' : 'Entrar'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
