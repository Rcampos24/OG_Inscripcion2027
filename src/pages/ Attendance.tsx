import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  X,
  Save,
  Users,
  ClipboardCheck,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { CATEGORIES, TRAINING_DAYS, type AttendanceStatus, type Category } from '../types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { canViewAllCategories } from '@/lib/roles';

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; active: string; icon: typeof Check }> = {
  Presente: { label: 'Presente', color: 'text-emerald-700', active: 'bg-emerald-500 text-white border-emerald-500', icon: Check },
  Ausente: { label: 'Ausente', color: 'text-red-700', active: 'bg-red-500 text-white border-red-500', icon: X },
};

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function isTrainingDay(dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00');
  return TRAINING_DAYS.includes(d.getDay() as 1 | 3 | 4);
}

export default function Attendance() {
  const { user } = useAuth();
  const { players, attendance, saveAttendance, configured } = useData();
  const seesAllCategories = canViewAllCategories(user);
  const fixedCategory = (seesAllCategories ? undefined : user?.category) as Category | undefined;

  const [category, setCategory] = useState<Category>(fixedCategory ?? CATEGORIES[0]);
  const [date, setDate] = useState(todayStr());
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const roster = useMemo(
    () => players.filter((p) => p.category === category),
    [players, category]
  );

  // load existing attendance for date+category into draft
  useEffect(() => {
    const existing = attendance.filter((a) => a.date === date && a.category === category);
    const map: Record<string, AttendanceStatus> = {};
    existing.forEach((a) => {
      map[a.playerId] = a.status;
    });
    // default all roster to Presente
    roster.forEach((p) => {
      if (!map[p.id]) map[p.id] = 'Presente';
    });
    setDraft(map);
  }, [attendance, date, category, roster]);

  const trainingDay = isTrainingDay(date);
  const setStatus = (playerId: string, status: AttendanceStatus) => {
    setDraft((d) => ({ ...d, [playerId]: status }));
  };

  const markAll = (status: AttendanceStatus) => {
    const map: Record<string, AttendanceStatus> = {};
    roster.forEach((p) => (map[p.id] = status));
    setDraft(map);
  };

  const presentCount = Object.values(draft).filter((s) => s === 'Presente').length;
  const absentCount = Object.values(draft).filter((s) => s === 'Ausente').length;
  const rate = roster.length ? Math.round((presentCount / roster.length) * 100) : 0;

  const onSave = async () => {
    setSaving(true);
    setSaved(false);
    const records = roster.map((p) => ({
      id: `a-${date}-${p.id}`,
      date,
      category,
      playerId: p.id,
      professorId: user?.id ?? 'u-admin',
      status: draft[p.id] ?? 'Presente',
    }));
    await saveAttendance(records);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3500);
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      {/* Controls */}
      <div className="card p-4 lg:p-5">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 grid sm:grid-cols-2 gap-4">
            {!fixedCategory ? (
              <div>
                <label className="label">Categoría</label>
                <select
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="label">Categoría asignada</label>
                <div className="input flex items-center justify-between bg-slate-50">
                  <span className="font-semibold text-slate-800">{category}</span>
                  <span className="chip bg-sky-100 text-sky-700">Tu categoría</span>
                </div>
              </div>
            )}
            <div>
              <label className="label">Fecha de entrenamiento</label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="date"
                  className="input pl-10"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {!trainingDay && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            <Info className="h-4 w-4 mt-0.5 shrink-0" />
            <span>Los entrenamientos son <strong>Lunes, Miércoles y Jueves</strong>. La fecha seleccionada no es un día de entrenamiento.</span>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
        <SummaryCard icon={Users} label="Jugadores" value={roster.length} tone="slate" />
        <SummaryCard icon={Check} label="Presentes" value={presentCount} tone="emerald" />
        <SummaryCard icon={ClipboardCheck} label="% Asistencia" value={`${rate}%`} tone="sky" />
      </div>

      {/* Roster */}
      <div className="card">
        <div className="flex items-center justify-between gap-3 rounded-t-xl border-b border-slate-200 px-4 py-3.5 sm:rounded-t-2xl lg:px-5">
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-slate-900 text-sm">Lista de asistencia — {category}</h2>
            <p className="text-xs text-slate-500">{roster.length} jugadores · {date}</p>
          </div>
          <button
            onClick={() => markAll('Presente')}
            className="shrink-0 rounded-lg px-2 py-2.5 text-xs font-semibold text-emerald-700 hover:underline sm:py-1.5"
          >
            <span className="sm:hidden">Todos presentes</span>
            <span className="hidden sm:inline">Marcar todos presentes</span>
          </button>
        </div>

        {roster.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No hay jugadores en esta categoría.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {roster.map((p, idx) => {
              const status = draft[p.id] ?? 'Presente';
              return (
                <li key={p.id} className="flex items-center gap-3 px-4 lg:px-5 py-3 hover:bg-slate-50/60 transition">
                  <div className="hidden h-8 w-8 shrink-0 rounded-full bg-slate-100 text-slate-600 items-center justify-center text-xs font-bold sm:flex">
                    {idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{p.fullName}</p>
                    <p className="text-xs text-slate-500">{p.rut}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(Object.keys(STATUS_CONFIG) as AttendanceStatus[]).map((s) => {
                      const cfg = STATUS_CONFIG[s];
                      const Icon = cfg.icon;
                      const isActive = status === s;
                      return (
                        <button
                          key={s}
                          onClick={() => setStatus(p.id, s)}
                          aria-label={`${cfg.label}: ${p.fullName}`}
                          aria-pressed={isActive}
                          className={`inline-flex h-11 min-w-[2.75rem] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition sm:h-9 ${
                            isActive ? cfg.active : `border-slate-200 bg-white text-slate-500 hover:border-slate-300`
                          }`}
                        >
                          <Icon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          <span className="hidden sm:inline">{cfg.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-between gap-3 rounded-b-xl border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] backdrop-blur sm:rounded-b-2xl lg:bottom-0 lg:bg-slate-50/95 lg:px-5 lg:py-4 lg:shadow-none">
          <p className="min-w-0 text-xs text-slate-500">
            <span className="block font-semibold text-slate-700">{presentCount} presentes · {absentCount} ausentes</span>
            <span className="hidden lg:block">
              {configured ? 'Se guardará en Google Sheets.' : 'Modo local — los datos se guardan en memoria.'}
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-3">
            {saved && (
              <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 animate-fade-in" role="status">
                <CheckCircle2 className="h-4 w-4" /> Guardado
              </span>
            )}
            <button onClick={onSave} disabled={saving || roster.length === 0} className="btn-accent">
              <Save className="h-4 w-4" />
              {saving ? 'Guardando…' : 'Guardar'}<span className="hidden sm:inline">&nbsp;asistencia</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Check;
  label: string;
  value: string | number;
  tone: 'slate' | 'emerald' | 'sky';
}) {
  const tones: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    sky: 'bg-sky-100 text-sky-600',
  };
  return (
    <div className="card flex flex-col items-start gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xl font-bold leading-none text-slate-900 sm:text-2xl">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}
