import {
  CATEGORIES,
  type AttendanceRecord,
  type Category,
  type Player,
  type RegistrationRecord,
  type User,
} from '../types';

const PROFESSOR_NAMES = [
  'Carlos Muñoz',
  'Pedro Sanhueza',
  'Andrés Rojas',
  'Luis Tapia',
  'Marco Pérez',
  'Felipe Cárdenas',
  'Diego Núñez',
  'Rodrigo Vera',
  'Hernán Soto',
  'Cristian Mella',
  'Patricio Galaz',
  'Sebastián Roco',
  'Jorge Vargas',
  'Matías Fernández',
];

export const mockUsers: User[] = [
  {
    id: 'u-admin',
    username: 'admin',
    email: 'admin@clubdeportivo.cl',
    // Contraseñas de prueba solo en desarrollo; en producción quedan vacías (no hay login local)
    password: import.meta.env.DEV ? 'admin123' : '',
    role: 'admin',
    fullName: 'Administrador General',
  },
  ...PROFESSOR_NAMES.map((name, i) => ({
    id: `u-prof-${i + 1}`,
    username: `profesor${i + 1}`,
    email: `profesor${i + 1}@clubdeportivo.cl`,
    password: import.meta.env.DEV ? 'profesor123' : '',
    role: 'professor' as const,
    fullName: name,
    category: CATEGORIES[Math.floor(i / 2) % CATEGORIES.length] as Category,
  })),
];

const FIRST_NAMES = [
  'Benjamín', 'Mateo', 'Vicente', 'Agustín', 'Tomas', 'Lucas', 'Martín', 'Joaquín',
  'Emilio', 'Santiago', 'Alonso', 'Diego', 'Cristóbal', 'Renata', 'Isidora', 'Florencia',
  'Martina', 'Emilia', 'Catalina', 'Antonia', 'Francisca', 'Trinidad', 'Constanza',
  'Valentina', 'Sofía', 'Daniela', 'Ignacio', 'Matías', 'Sebastián', 'Nicolás',
];

const LAST_NAMES = [
  'González', 'Muñoz', 'Rojas', 'Díaz', 'Pérez', 'Soto', 'Contreras', 'Silva',
  'Martínez', 'Sepúlveda', 'Fuentes', 'Herrera', 'Tapia', 'Ramírez', 'Flores',
  'Castillo', 'Reyes', 'Gutiérrez', 'Vásquez', 'Carrasco', 'Bravo', 'Espinoza',
];

function seededRut(i: number): string {
  const n = 18000000 + i * 137;
  const dv = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'K'][i % 11];
  return `${n.toLocaleString('es-CL')}-${dv}`;
}

function birthForCategory(cat: Category): string {
  const year = new Date().getFullYear();
  const num = parseInt(cat.replace(/\D/g, ''), 10);
  if (!isNaN(num)) {
    return `${year - num}-0${(num % 9) + 1}-1${(num % 8) + 1}`;
  }
  return `${year - 25}-05-20`;
}

export const mockPlayers: Player[] = (() => {
  const players: Player[] = [];
  let i = 0;
  for (const cat of CATEGORIES) {
    for (let p = 0; p < 20; p++) {
      const first = FIRST_NAMES[(i * 3 + p) % FIRST_NAMES.length];
      const last = LAST_NAMES[(i * 5 + p * 2) % LAST_NAMES.length];
      players.push({
        id: `p-${i * 20 + p + 1}`,
        fullName: `${first} ${last}`,
        rut: seededRut(i * 20 + p),
        birthDate: birthForCategory(cat),
        category: cat,
        emergencyContact: `+56 9 ${8000 + i}${1000 + p}`,
        medicalNotes: i % 7 === 0 && p === 0 ? 'Asma — llevar inhalador.' : '',
      });
      i++;
    }
  }
  return players;
})();

function dateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export const mockAttendance: AttendanceRecord[] = (() => {
  const records: AttendanceRecord[] = [];
  let id = 1;
  // generate ~14 weeks of history on training days
  for (let weeks = 14; weeks >= 0; weeks--) {
    [1, 3, 4].forEach((dow) => {
      const date = new Date();
      date.setDate(date.getDate() - weeks * 7 - ((date.getDay() - dow + 7) % 7));
      const dateStr = date.toISOString().slice(0, 10);
      CATEGORIES.forEach((cat, ci) => {
        const profIndex = ci * 2;
        const prof = mockUsers[1 + profIndex];
        if (!prof) return;
        const roster = mockPlayers.filter((pl) => pl.category === cat);
        roster.forEach((pl, pi) => {
          // ~78% present, variance by category
          const presentBias = ci < 4 ? 0.82 : 0.72;
          const r = Math.sin(id * 1.3 + weeks) * 0.5 + 0.5;
          const status: AttendanceRecord['status'] = r < presentBias ? 'Presente' : 'Ausente';
          records.push({
            id: `a-${id++}`,
            date: dateStr,
            category: cat,
            playerId: pl.id,
            professorId: prof.id,
            status,
          });
        });
      });
    });
  }
  return records;
})();

export const mockRegistrations: RegistrationRecord[] = [
  {
    id: 'r-1',
    timestamp: dateDaysAgo(2),
    fullName: 'Tomás Bravo',
    rut: '19.234.567-8',
    birthDate: '2015-04-12',
    category: 'M6 - M10',
    valorMensualidad: 'Por definir',
    readRegulation: true,
    email: 'carla.bravo@ejemplo.cl',
    emergencyContactName: 'Carla Bravo',
    emergencyContactPhone: '+56 9 8123 4567',
    healthSystem: 'Fonasa',
    insurance: 'No posee',
    preexistingConditions: 'Ninguna',
    allergies: 'Ninguna',
    medications: 'Ninguno',
    recentInjuries: 'Ninguna',
    consentPersonalData: true,
    consentImage: true,
    guardianName: 'Carla Bravo',
    guardianRut: '15.678.901-2',
    declarationAccepted: true,
    externalApiStatus: 'Sincronizado',
  },
  {
    id: 'r-2',
    timestamp: dateDaysAgo(5),
    fullName: 'Isidora Flores',
    rut: '20.876.543-2',
    birthDate: '2013-09-03',
    category: 'M12',
    valorMensualidad: 'Por definir',
    readRegulation: false,
    email: 'isidora.flores@ejemplo.cl',
    emergencyContactName: 'Mario Flores',
    emergencyContactPhone: '+56 9 9988 7766',
    healthSystem: 'Isapre',
    insurance: 'Seguro escolar',
    preexistingConditions: 'Ninguna',
    allergies: 'Aspirina',
    medications: 'Ninguno',
    recentInjuries: 'Ninguna',
    consentPersonalData: true,
    consentImage: false,
    guardianName: 'Mario Flores',
    guardianRut: '12.345.678-5',
    declarationAccepted: true,
    externalApiStatus: 'Pendiente',
  },
];
