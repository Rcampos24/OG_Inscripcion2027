import { useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Trophy,
  CalendarRange,
  Download,
  Printer,
  RefreshCw,
  Filter,
  CheckCircle2,
  AlertCircle,
  UserX,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import { CATEGORIES, type Category } from '../types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { canViewAllCategories } from '@/lib/roles';

type Preset = '30d' | '6m';

const PRESETS: { key: Preset; label: string; days: number }[] = [
  { key: '30d', label: 'Últimos 30 días', days: 30 },
  { key: '6m', label: 'Últimos 6 meses', days: 180 },
];

function fmtDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

export default function Reports() {
  const { user, users } = useAuth();
  const { attendance, players, configured, syncReportToSheets } = useData();
  const seesAllCategories = canViewAllCategories(user);
  const fixedCat = user?.role === 'professor' ? (user.category as Category | undefined) : undefined;

  const [preset, setPreset] = useState<Preset>('30d');
  const [category, setCategory] = useState<Category | 'all'>(fixedCat ?? 'all');
  const [profId, setProfId] = useState<string>('all');
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const days = PRESETS.find((p) => p.key === preset)!.days;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  const professors = useMemo(
    () => users.filter((u) => u.role !== 'admin'),
    [users]
  );

  const filtered = useMemo(() => {
    return attendance.filter((a) => {
      if (a.date < cutoffStr) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (profId !== 'all' && a.professorId !== profId) return false;
      return true;
    });
  }, [attendance, cutoffStr, category, profId]);

  // Summary metrics
  const metrics = useMemo(() => {
    const total = filtered.length;
    const present = filtered.filter((a) => a.status === 'Presente').length;
    const absent = total - present;
    const rate = total ? Math.round((present / total) * 100) : 0;
    const sessions = new Set(filtered.map((a) => `${a.date}|${a.category}`)).size;

    const byCat: Record<string, { total: number; present: number }> = {};
    filtered.forEach((a) => {
      byCat[a.category] ??= { total: 0, present: 0 };
      byCat[a.category].total++;
      if (a.status === 'Presente') byCat[a.category].present++;
    });
    const catRates = Object.entries(byCat).map(([c, v]) => ({ cat: c, rate: v.total ? Math.round((v.present / v.total) * 100) : 0 }));
    catRates.sort((a, b) => b.rate - a.rate);
    const highest = catRates[0];
    const lowest = catRates[catRates.length - 1];

    return { total, present, absent, rate, sessions, catRates, highest, lowest };
  }, [filtered]);

  // Trend over time (per date)
  const trend = useMemo(() => {
    const byDate: Record<string, { total: number; present: number }> = {};
    filtered.forEach((a) => {
      byDate[a.date] ??= { total: 0, present: 0 };
      byDate[a.date].total++;
      if (a.status === 'Presente') byDate[a.date].present++;
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, v]) => ({ date: fmtDate(d), rate: v.total ? Math.round((v.present / v.total) * 100) : 0, count: v.total }));
  }, [filtered]);

  // Category comparison
  const catChart = metrics.catRates.map((c) => ({ category: c.cat, rate: c.rate }));

  const exportCsv = () => {
    const headers = ['Fecha', 'Categoría', 'Jugador', 'Profesor', 'Estado'];
    const playerName = (id: string) => players.find((p) => p.id === id)?.fullName ?? id;
    const profName = (id: string) => users.find((u) => u.id === id)?.fullName ?? id;
    const rows = filtered.map((a) => [a.date, a.category, playerName(a.playerId), profName(a.professorId), a.status]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_asistencia_${preset}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printReport = () => window.print();

  const syncToSheets = async () => {
    setSyncing(true);
    setSyncResult(null);
    const rows = filtered.map((a) => ({
      date: a.date,
      category: a.category,
      playerId: a.playerId,
      professorId: a.professorId,
      status: a.status,
    }));
    const res = await syncReportToSheets(rows);
    setSyncing(false);
    setSyncResult(res.ok ? { ok: true, msg: 'Reporte sincronizado con Google Sheets.' } : { ok: false, msg: res.error ?? 'Error' });
    setTimeout(() => setSyncResult(null), 4000);
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      {/* Filters */}
      <div className="card p-4 lg:p-5">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-semibold text-slate-700">Filtros</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label">Rango de fechas</label>
            <div className="flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPreset(p.key)}
                  className={`min-h-[2.75rem] flex-1 rounded-lg border px-2 py-2 text-xs font-semibold transition sm:min-h-0 ${
                    preset === p.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          {seesAllCategories && (
            <>
              <div>
                <label className="label">Categoría</label>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value as Category | 'all')}>
                  <option value="all">Todas</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Profesor</label>
                <select className="input" value={profId} onChange={(e) => setProfId(e.target.value)}>
                  <option value="all">Todos</option>
                  {professors.map((p) => <option key={p.id} value={p.id}>{p.fullName} · {p.category}</option>)}
                </select>
              </div>
            </>
          )}
          {!seesAllCategories && fixedCat && (
            <div>
              <label className="label">Categoría</label>
              <div className="input bg-slate-50 font-semibold">{fixedCat}</div>
            </div>
          )}
          <div className="flex items-end">
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600 w-full">
              <CalendarRange className="h-3.5 w-3.5 inline mr-1" />
              {filtered.length} registros · {metrics.sessions} sesiones
            </div>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4">
        <MetricCard icon={TrendingUp} label="% Asistencia promedio" value={`${metrics.rate}%`} tone="emerald" />
        <MetricCard icon={UserX} label="Ausentes" value={metrics.absent} sub={metrics.total ? `${100 - metrics.rate}% del total` : ''} tone="rose" />
        <MetricCard icon={BarChart3} label="Sesiones realizadas" value={metrics.sessions} tone="sky" />
        <MetricCard icon={Trophy} label="Categoría top" value={metrics.highest?.cat ?? '—'} sub={metrics.highest ? `${metrics.highest.rate}%` : ''} tone="amber" />
        <MetricCard wide icon={TrendingDown} label="Categoría menor" value={metrics.lowest?.cat ?? '—'} sub={metrics.lowest ? `${metrics.lowest.rate}%` : ''} tone="rose" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 card p-4 sm:p-5">
          <h2 className="font-bold text-slate-900 text-sm mb-1">Tendencia de asistencia</h2>
          <p className="text-xs text-slate-500 mb-4">% de presentes por día.</p>
          <div className="h-56 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={28} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="rate" name="% Asistencia" stroke="#16a34a" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 card p-4 sm:p-5">
          <h2 className="font-bold text-slate-900 text-sm mb-1">Por categoría</h2>
          <p className="text-xs text-slate-500 mb-4">% asistencia promedio.</p>
          <div className="-mx-1 overflow-x-auto px-1">
            <div className="h-56 sm:h-64" style={{ minWidth: Math.max(catChart.length * 64, 0) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catChart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => (v.length > 11 ? `${v.slice(0, 10)}…` : v)} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="rate" name="% Asistencia" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Export actions */}
      <div className="card p-4 sm:p-5 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-slate-900 text-sm">Exportar & sincronizar</h2>
            <p className="text-xs text-slate-500">Descarga, imprime o envía el reporte a Google Sheets.</p>
          </div>
          <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button onClick={exportCsv} className="btn-secondary">
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
            <button onClick={printReport} className="btn-secondary">
              <Printer className="h-4 w-4" /> Imprimir
            </button>
            <button onClick={syncToSheets} disabled={!configured || syncing} className="btn-accent">
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Sincronizando…' : 'Sincronizar con Sheets'}
            </button>
          </div>
        </div>
        {!configured && (
          <p className="mt-3 text-xs text-amber-700 flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5" /> Configura Apps Script en el panel de Configuración para sincronizar.
          </p>
        )}
        {syncResult && (
          <div className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
            syncResult.ok ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {syncResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {syncResult.msg}
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
  wide,
}: {
  wide?: boolean;
  icon: typeof TrendingUp;
  label: string;
  value: string | number;
  sub?: string;
  tone: 'emerald' | 'sky' | 'amber' | 'rose';
}) {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-100 text-emerald-600',
    sky: 'bg-sky-100 text-sky-600',
    amber: 'bg-amber-100 text-amber-600',
    rose: 'bg-rose-100 text-rose-600',
  };
  return (
    <div className={`card p-4 ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-bold text-slate-900 leading-none truncate">{value}</p>
      {sub && <p className="text-xs font-semibold text-slate-500 mt-0.5">{sub}</p>}
      <p className="text-xs text-slate-500 mt-1.5">{label}</p>
    </div>
  );
}
