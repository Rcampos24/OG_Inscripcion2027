import { ArrowLeft } from 'lucide-react';
import type { RegistrationInput } from '@/types';
import { formatRut } from '@/lib/rut';
import type { RegistrationErrors } from '@/lib/registration';
import FormField from './FormField';

type Key = keyof RegistrationInput;

interface Props {
  form: RegistrationInput;
  errors: RegistrationErrors;
  onChange: <K extends Key>(key: K, value: RegistrationInput[K]) => void;
  onBack: () => void;
}

const RUT_KEYS: Key[] = ['rut', 'guardianRut'];

export default function RegistrationDetailsForm({ form, errors, onChange, onBack }: Props) {
  const text = (key: Key) => ({
    id: `reg-${key}`,
    value: String(form[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange(key, (RUT_KEYS.includes(key) ? formatRut(e.target.value) : e.target.value) as RegistrationInput[typeof key]),
    className: `input ${errors[key] ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : ''}`,
    'aria-invalid': Boolean(errors[key]),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <span className="chip bg-emerald-100 text-emerald-700">Categoría: {form.category}</span>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Cambiar categoría
        </button>
      </div>

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Datos del jugador</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <FormField id="reg-fullName" label="Nombre completo del jugador" error={errors.fullName}>
              <input {...text('fullName')} placeholder="Nombre y apellidos" />
            </FormField>
          </div>
          <FormField id="reg-rut" label="RUT" error={errors.rut} hint="Se da formato automáticamente.">
            <input {...text('rut')} placeholder="12.345.678-K" inputMode="text" maxLength={12} />
          </FormField>
          <FormField id="reg-birthDate" label="Fecha de nacimiento" error={errors.birthDate}>
            <input {...text('birthDate')} type="date" />
          </FormField>
          <div className="sm:col-span-2">
            <FormField id="reg-email" label="Correo electrónico" error={errors.email}>
              <input {...text('email')} type="email" placeholder="correo@ejemplo.com" />
            </FormField>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Contacto de emergencia</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField id="reg-emergencyContactName" label="Nombre del contacto" error={errors.emergencyContactName}>
            <input {...text('emergencyContactName')} />
          </FormField>
          <FormField id="reg-emergencyContactPhone" label="Teléfono del contacto" error={errors.emergencyContactPhone}>
            <input {...text('emergencyContactPhone')} type="tel" placeholder="+56 9 1234 5678" />
          </FormField>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Información médica</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField id="reg-healthSystem" label="Sistema de salud (Isapre / Fonasa)" error={errors.healthSystem}>
            <input {...text('healthSystem')} />
          </FormField>
          <FormField id="reg-insurance" label='Seguro de accidente' error={errors.insurance} hint={'Escribe el nombre o "No posee".'}>
            <input {...text('insurance')} />
          </FormField>
          <FormField id="reg-preexistingConditions" label="Enfermedad" hint={'Escribe "Ninguna" si no aplica.'}>
            <input {...text('preexistingConditions')} />
          </FormField>
          <FormField id="reg-allergies" label="Alergia" hint={'Escribe "Ninguna" si no aplica.'}>
            <input {...text('allergies')} />
          </FormField>
          <FormField id="reg-medications" label="Medicamentos" hint={'Escribe "Ninguno" si no aplica.'}>
            <input {...text('medications')} />
          </FormField>
          <FormField id="reg-recentInjuries" label="Lesiones" hint={'Escribe "Ninguna" si no aplica.'}>
            <input {...text('recentInjuries')} />
          </FormField>
        </div>
      </section>
    </div>
  );
}
