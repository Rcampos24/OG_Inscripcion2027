import type { RegistrationInput } from '@/types';
import { formatRut } from '@/lib/rut';
import type { RegistrationErrors } from '@/lib/registration';
import FormField from './FormField';

type BoolKey = 'consentPersonalData' | 'consentImage' | 'declarationAccepted';

interface Props {
  form: RegistrationInput;
  errors: RegistrationErrors;
  onChange: <K extends keyof RegistrationInput>(key: K, value: RegistrationInput[K]) => void;
}

const CONSENTS: { key: BoolKey; required: boolean; title: string; body: string }[] = [
  {
    key: 'consentPersonalData',
    required: true,
    title: 'Uso de datos personales y de salud',
    body: 'Autorizo a Old Green Rugby Club a tratar mis datos personales (nombre, RUT, contacto) y de salud (antecedentes médicos, alergias, lesiones y estado físico) para resguardar mi integridad en el ámbito deportivo, gestionar asistencia médica de urgencia, tramitar seguros de accidente y realizar mis fichajes ante ligas y federaciones.',
  },
  {
    key: 'consentImage',
    required: false,
    title: 'Autorización de uso de imagen',
    body: 'Autorizo al club a fotografiar y grabar mi imagen durante partidos, entrenamientos y eventos, y a publicarla con fines institucionales en sus redes sociales y sitio web oficial.',
  },
];

export default function ConsentSection({ form, errors, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Consentimiento y protección de datos</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Conforme a la Ley N° 19.628 y su modificación por la Ley N° 21.719, puede ejercer sus derechos de acceso, rectificación, supresión, oposición y portabilidad escribiendo a{' '}
            <a href="mailto:contacto@oldgreenrugbyclub.cl" className="font-semibold text-emerald-700 hover:underline">contacto@oldgreenrugbyclub.cl</a>.
          </p>
        </div>

        {CONSENTS.map((c) => {
          const checked = form[c.key];
          const error = errors[c.key];
          return (
            <label
              key={c.key}
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                error ? 'border-red-300 bg-red-50/40' : checked ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(c.key, e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs leading-relaxed text-slate-700">
                <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  c.required ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {c.required ? 'Obligatorio' : 'Opcional'}
                </span>
                <strong className="block text-sm text-slate-900">{c.title}</strong>
                {c.body}
                {error && <span className="mt-1.5 block font-medium text-red-600">{error}</span>}
              </span>
            </label>
          );
        })}
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 p-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Adulto responsable</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Padre, madre o tutor legal. Debe completar este formulario si el jugador es menor de 18 años.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField id="reg-guardianName" label="Nombre Adulto Responsable" error={errors.guardianName}>
            <input
              id="reg-guardianName"
              className={`input ${errors.guardianName ? 'border-red-400' : ''}`}
              value={form.guardianName}
              onChange={(e) => onChange('guardianName', e.target.value)}
              placeholder="Nombre y apellido"
            />
          </FormField>
          <FormField id="reg-guardianRut" label="RUT Responsable" error={errors.guardianRut}>
            <input
              id="reg-guardianRut"
              className={`input ${errors.guardianRut ? 'border-red-400' : ''}`}
              value={form.guardianRut}
              onChange={(e) => onChange('guardianRut', formatRut(e.target.value))}
              placeholder="12.345.678-K"
              maxLength={12}
            />
          </FormField>
        </div>
      </div>

      <label className={`flex items-start gap-3 cursor-pointer text-sm text-slate-700 rounded-xl border p-4 ${
        errors.declarationAccepted ? 'border-red-300 bg-red-50/40' : 'border-slate-200'
      }`}>
        <input
          type="checkbox"
          checked={form.declarationAccepted}
          onChange={(e) => onChange('declarationAccepted', e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <span>
          Declaro que toda la información entregada en este formulario es fidedigna y actualizada.
          {errors.declarationAccepted && <span className="mt-1 block text-xs font-medium text-red-600">{errors.declarationAccepted}</span>}
        </span>
      </label>
    </div>
  );
}
