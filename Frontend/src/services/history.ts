import type { CompareResponse, HistoryEntry } from '../types';

const STORAGE_KEY = 'cleandiff_sanitized_history';
const MAX_ENTRIES = 10;

/**
 * Lee el historial guardado en localStorage.
 * Si no existe o está corrupto, devuelve un arreglo vacío sin romper la app.
 */
export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

/**
 * Guarda una comparación en localStorage aplicando la regla de seguridad:
 * SOLO se guarda si 'result.sanitized' es true (nunca archivos originales sin limpiar).
 * Mantiene un máximo de 10 registros eliminando el más antiguo.
 */
export function saveToHistory(result: CompareResponse): HistoryEntry[] {
  // Regla de privacidad por diseño: si el usuario desactivó la sanitización, no guardamos nada
  if (!result.sanitized) {
    return loadHistory();
  }

  const current = loadHistory();
  const newEntry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    format: result.format,
    result,
  };

  // Agregamos la nueva entrada al inicio y recortamos a máximo 10 elementos
  const updated = [newEntry, ...current].slice(0, MAX_ENTRIES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Borra por completo el historial local del navegador.
 */
export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}