import { Download, FileText, ChevronRight } from 'lucide-react';
import { CATEGORIES, type Category } from '@/types';

const REGLAMENTO_URL = 'https://drive.google.com/file/d/1iVcZ9cqRZ2A7sK5BGFTWC1TYy9nC2pc4/view?usp=sharing';

interface Props {
  category: Category;
  onCategoryChange: (c: Category) => void;
  valorMensualidad: string;
  onDownload: () => void;
  accepted: boolean;
  onAcceptedChange: (v: boolean) => void;
  onContinue: () => void;
}

export default function RegulationStep({ category, onCategoryChange, valorMensualidad, onDownload, accepted, onAcceptedChange, onContinue }: Props) {
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <label className="label" htmlFor="reg-categoria">Categoría</label>
        <select
          id="reg-categoria"
          className="input"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value as Category)}
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <p className="mt-2 text-sm text-slate-700">Valor mensualidad: <strong className="text-slate-900">{valorMensualidad}</strong></p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Reglamento Interno</h3>
        </div>
        <p className="text-xs text-slate-600">Revisa el reglamento completo antes de continuar.</p>
        <a
          href={REGLAMENTO_URL}
          target="_blank"
          rel="noreferrer"
          onClick={onDownload}
          className="btn-secondary text-xs py-2"
        >
          <Download className="h-3.5 w-3.5" /> Descargar reglamento (PDF)
        </a>
        <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900 mb-1">Resumen del reglamento</p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>El pago de la cuota mensual debe realizarse dentro de los primeros 5 días de cada mes.</li>
            <li>Respetar el código de conducta y fair play del club.</li>
            <li>Se sugiere contar con seguro de accidente complementario al día.</li>
          </ol>
        </div>
      </div>

      <label className="flex items-start gap-3 cursor-pointer text-sm text-slate-700">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => onAcceptedChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <span>He leído y acepto los términos del Reglamento Interno.</span>
      </label>

      <div className="flex justify-end">
        <button type="button" onClick={onContinue} disabled={!accepted} className="btn-accent">
          Continuar al registro <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
