// Importamos createHash del módulo nativo 'node:crypto' para comparar huellas SHA-256 en RAM
import { createHash } from 'node:crypto';
// Importamos diffLines de la librería 'diff' para comparar texto línea por línea (archivos .log)
import { diffLines } from 'diff';
import { DiffItem, DiffStats } from '../../types/index.js';

/**
 * Calcula una huella SHA-256 en memoria RAM para un valor cualquiera.
 * Permite saber si dos secretos originales son distintos sin conservar ni exponer su texto real.
 */
function hashValue(val: unknown): string {
  const serialized = JSON.stringify(val) ?? 'undefined';
  return createHash('sha256').update(serialized).digest('hex');
}

/**
 * Convierte un objeto anidado (JSON o YAML) en un diccionario plano de rutas clave -> valor.
 * Ejemplo: { server: { port: 3001 } } se convierte en { "server.port": 3001 }.
 */
function flattenObject(
  obj: unknown,
  prefix = '',
  result: Record<string, unknown> = {}
): Record<string, unknown> {
  // Si no es un objeto o es un arreglo, lo guardamos directamente como valor final
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    result[prefix || 'root'] = obj;
    return result;
  }

  const entries = Object.entries(obj as Record<string, unknown>);

  // Si es un objeto vacío {}, lo registramos para no perder la clave
  if (entries.length === 0 && prefix) {
    result[prefix] = {};
    return result;
  }

  for (const [key, value] of entries) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      // Llamada recursiva para objetos anidados
      flattenObject(value, path, result);
    } else {
      result[path] = value;
    }
  }

  return result;
}

/**
 * Compara dos estructuras de datos (.env, JSON o YAML) clave por clave.
 * - dataA / dataB: estructuras YA SANITIZADAS (los únicos valores que se devuelven en la respuesta).
 * - rawDataA / rawDataB (opcionales): estructuras originales en RAM usadas solo para comparar hashes SHA-256
 *   y detectar si un secreto cambió aunque ambos lados muestren [REDACTED_...].
 */
export function diffStructured(
  dataA: unknown,
  dataB: unknown,
  rawDataA?: unknown,
  rawDataB?: unknown
): { diffs: DiffItem[]; stats: DiffStats } {
  const flatA = flattenObject(dataA);
  const flatB = flattenObject(dataB);

  // Si se proporcionaron datos originales, los aplanamos temporalmente solo para calcular hashes
  const flatRawA = rawDataA !== undefined ? flattenObject(rawDataA) : null;
  const flatRawB = rawDataB !== undefined ? flattenObject(rawDataB) : null;

  // Unimos todas las claves únicas de A y B y las ordenamos alfabéticamente para una lectura estable
  const allKeys = Array.from(
    new Set([...Object.keys(flatA), ...Object.keys(flatB)])
  ).sort();

  const diffs: DiffItem[] = [];
  const stats: DiffStats = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  for (const key of allKeys) {
    const inA = Object.prototype.hasOwnProperty.call(flatA, key);
    const inB = Object.prototype.hasOwnProperty.call(flatB, key);

    if (!inA && inB) {
      // La clave solo existe en B -> fue agregada
      diffs.push({ key, status: 'added', newValue: flatB[key] });
      stats.added++;
    } else if (inA && !inB) {
      // La clave solo existe en A -> fue eliminada
      diffs.push({ key, status: 'removed', oldValue: flatA[key] });
      stats.removed++;
    } else {
      // La clave existe en ambos lados: siempre devolveremos los valores sanitizados (valA / valB)
      const valA = flatA[key];
      const valB = flatB[key];

      // Si contamos con los valores originales en RAM, comparamos sus hashes SHA-256
      // Así detectamos cambios en secretos aunque valA y valB sean ambos "[REDACTED_SECRET]"
      const isEqual =
        flatRawA && flatRawB
          ? hashValue(flatRawA[key]) === hashValue(flatRawB[key])
          : JSON.stringify(valA) === JSON.stringify(valB);

      if (isEqual) {
        diffs.push({ key, status: 'unchanged', oldValue: valA, newValue: valB });
        stats.unchanged++;
      } else {
        diffs.push({ key, status: 'modified', oldValue: valA, newValue: valB });
        stats.modified++;
      }
    }
  }

  return { diffs, stats };
}

/**
 * Compara dos arreglos de líneas provenientes de archivos .log usando diffLines.
 */
export function diffLogs(
  linesA: string[],
  linesB: string[]
): { diffs: DiffItem[]; stats: DiffStats } {
  // Unimos las líneas con '\n' para pasarlas al motor diffLines
  const textA = linesA.join('\n') + (linesA.length ? '\n' : '');
  const textB = linesB.join('\n') + (linesB.length ? '\n' : '');

  const changes = diffLines(textA, textB);
  const diffs: DiffItem[] = [];
  const stats: DiffStats = { added: 0, removed: 0, modified: 0, unchanged: 0 };

  for (const part of changes) {
    // Separamos cada bloque de cambio en líneas individuales quitando el salto final vacío
    const partLines = part.value.replace(/\n$/, '').split('\n');

    for (const line of partLines) {
      if (part.added) {
        diffs.push({ status: 'added', newValue: line });
        stats.added++;
      } else if (part.removed) {
        diffs.push({ status: 'removed', oldValue: line });
        stats.removed++;
      } else {
        diffs.push({ status: 'unchanged', oldValue: line, newValue: line });
        stats.unchanged++;
      }
    }
  }

  return { diffs, stats };
}