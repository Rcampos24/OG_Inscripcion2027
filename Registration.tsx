import { ExternalLink, QrCode } from 'lucide-react';
import { useData } from '@/context/DataContext';

const REGISTRATION_FORM_URL =
  'https://script.google.com/macros/s/AKfycbxJv005oN1jk_gNjEdOqrCiOEycRtG31Ba98jlf7sNa5xZgAWBEIFWvmTVqjP9t3pdk/exec';

export default function Registration() {
  const { registrations } = useData();
  const recent = registrations.slice(0, 5);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="card p-4 sm:p-6 lg:p-8">
            <div className="mb-4 flex items-center gap-3 sm:mb-6">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Inscripción 2027</h2>
                <p className="text-xs text-slate-500">Formulario de inscripción</p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-6 text-center sm:rounded-2xl sm:px-5 sm:py-8">
              <p className="text-sm font-semibold text-slate-800">Escanea el código QR para inscribirte</p>
              <p className="mt-1 text-sm text-slate-500">Completa el formulario de inscripción 2027 desde tu teléfono.</p>
              <div className="mx-auto mt-5 w-full max-w-[17rem] rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:mt-6">
                <img
                  src="/assets/images/qr-inscripcion-2027.png"
                  alt="Código QR actualizado para el formulario de inscripción 2027"
                  className="aspect-square w-full object-contain"
                />
              </div>
              <a
                href={REGISTRATION_FORM_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-accent mt-5 w-full sm:w-auto"
              >
                <ExternalLink className="h-4 w-4" /> Abrir formulario
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="card p-5">
            <h2 className="font-bold text-slate-900 mb-1">Inscripciones recientes</h2>
            <p className="text-xs text-slate-500 mb-4">Últimos jugadores registrados.</p>
            <ul className="space-y-2.5">
              {recent.map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">{r.fullName}</p>
                    <span className={`chip ${
                      r.externalApiStatus === 'Sincronizado' ? 'bg-emerald-100 text-emerald-700'
                      : r.externalApiStatus === 'Error' ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                    }`}>{r.externalApiStatus}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{r.rut} · {r.category}</p>
                </li>
              ))}
              {recent.length === 0 && <li className="text-sm text-slate-400 text-center py-6">Sin registros.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
