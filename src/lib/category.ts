import { CATEGORIES, type Category } from '@/types';

/**
 * El formulario de inscripción y la hoja de cálculo pueden escribir la categoría
 * con otro nombre (p. ej. "Adulta") o con distinto formato ("m13-m14").
 * Esta función la lleva al nombre oficial usado en el panel. Si no la reconoce,
 * devuelve el valor original para no ocultar datos.
 */

function key(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PLANTEL_SUPERIOR: Category = 'Plantel Superior (Adulta-Intermedia)';

const BY_KEY = new Map<string, Category>([
  ...CATEGORIES.map((c): [string, Category] => [key(c), c]),
  [key('Adulta'), PLANTEL_SUPERIOR],
  [key('Adulto'), PLANTEL_SUPERIOR],
  [key('Adultos'), PLANTEL_SUPERIOR],
  [key('Plantel Superior'), PLANTEL_SUPERIOR],
  [key('Adulta-Intermedia'), PLANTEL_SUPERIOR],
]);

export function normalizeCategory(raw: string | undefined): Category {
  if (!raw) return raw as unknown as Category;
  return BY_KEY.get(key(raw)) ?? (raw as Category);
}
