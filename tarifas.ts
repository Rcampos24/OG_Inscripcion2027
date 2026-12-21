import type { Category } from '@/types';

// Valor mensual por categoría (CLP). Completar con los valores 2027; null muestra "Por definir".
export const TARIFAS: Record<Category, number | null> = {
  'M6 - M10': null,
  'M12': null,
  'M13 - M14': null,
  'M16': null,
  'M18': null,
  'Femenina': null,
  'Plantel Superior (Adulta-Intermedia)': null,
};

export function formatMensualidad(category: Category): string {
  const value = TARIFAS[category];
  return value === null ? 'Por definir' : `$${value.toLocaleString('es-CL')}`;
}
