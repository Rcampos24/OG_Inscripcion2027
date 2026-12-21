export type Role = 'admin' | 'manager' | 'professor';

export type AttendanceStatus = 'Presente' | 'Ausente';

export const CATEGORIES = [
  'M6 - M10',
  'M12',
  'M13 - M14',
  'M16',
  'M18',
  'Femenina',
  'Plantel Superior (Adulta-Intermedia)',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const TRAINING_DAYS = [1, 3, 4] as const; // Lunes(1), Miércoles(3), Jueves(4)

export interface User {
  id: string;
  username: string;
  email: string;
  /** Solo existe en modo desarrollo local. El servidor nunca debe enviarla. */
  password?: string;
  role: Role;
  fullName: string;
  category?: Category; // assigned category for professors
}

export interface Player {
  id: string;
  fullName: string;
  rut: string;
  birthDate: string;
  category: Category;
  emergencyContact: string;
  medicalNotes: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  category: Category;
  playerId: string;
  professorId: string;
  status: AttendanceStatus;
}

export interface RegistrationInput {
  fullName: string;
  rut: string;
  birthDate: string;
  category: Category;
  valorMensualidad: string;
  readRegulation: boolean;
  email: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  healthSystem: string;
  insurance: string;
  preexistingConditions: string;
  allergies: string;
  medications: string;
  recentInjuries: string;
  consentPersonalData: boolean;
  consentImage: boolean;
  guardianName: string;
  guardianRut: string;
  declarationAccepted: boolean;
}

export interface RegistrationRecord extends RegistrationInput {
  id: string;
  timestamp: string;
  externalApiStatus: 'Pendiente' | 'Sincronizado' | 'Error';
}

export interface Settings {
  appsScriptUrl: string;
  sheetId: string;
  externalApiUrl: string;
}
