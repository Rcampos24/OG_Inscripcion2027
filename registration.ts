import { CATEGORIES, type RegistrationInput } from '@/types';
import { isValidRut, normalizeRut } from '@/lib/rut';

export const EMPTY_REGISTRATION: RegistrationInput = {
  fullName: '',
  rut: '',
  birthDate: '',
  category: CATEGORIES[0],
  valorMensualidad: '',
  readRegulation: false,
  email: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  healthSystem: '',
  insurance: '',
  preexistingConditions: '',
  allergies: '',
  medications: '',
  recentInjuries: '',
  consentPersonalData: false,
  consentImage: false,
  guardianName: '',
  guardianRut: '',
  declarationAccepted: false,
};

export type RegistrationErrors = Partial<Record<keyof RegistrationInput, string>>;

export function validateRegistration(
  form: RegistrationInput,
  existingRuts: string[]
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const required: (keyof RegistrationInput)[] = [
    'fullName',
    'birthDate',
    'email',
    'emergencyContactName',
    'emergencyContactPhone',
    'healthSystem',
    'insurance',
    'guardianName',
    'guardianRut',
  ];
  required.forEach((key) => {
    if (!String(form[key]).trim()) errors[key] = 'Campo obligatorio';
  });

  if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Correo no válido';

  if (!form.rut.trim()) {
    errors.rut = 'Campo obligatorio';
  } else if (!isValidRut(form.rut)) {
    errors.rut = 'El RUT no es válido. Revisa el dígito verificador.';
  } else if (existingRuts.includes(normalizeRut(form.rut))) {
    errors.rut = 'Este RUT ya se encuentra registrado en el club.';
  }

  if (form.guardianRut.trim() && !isValidRut(form.guardianRut)) {
    errors.guardianRut = 'El RUT no es válido.';
  }

  if (!form.consentPersonalData) errors.consentPersonalData = 'Debes otorgar este consentimiento para inscribirte';
  if (!form.declarationAccepted) errors.declarationAccepted = 'Debes confirmar la declaración';

  return errors;
}

export function medicalSummary(form: RegistrationInput): string {
  const parts = [
    form.healthSystem && `Sistema de salud: ${form.healthSystem}`,
    form.insurance && `Seguro: ${form.insurance}`,
    form.preexistingConditions && `Preexistentes: ${form.preexistingConditions}`,
    form.allergies && `Alergias: ${form.allergies}`,
    form.medications && `Medicamentos: ${form.medications}`,
    form.recentInjuries && `Lesiones: ${form.recentInjuries}`,
  ];
  return parts.filter(Boolean).join(' · ');
}
