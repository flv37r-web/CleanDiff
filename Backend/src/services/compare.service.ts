import {
  CompareRequest,
  CompareResponse,
  SanitizeSummary,
} from '../types/index.js';
import { parseEnv } from './parsers/env.parser.js';
import { parseJson } from './parsers/json.parser.js';
import { parseYaml } from './parsers/yaml.parser.js';
import { parseLog } from './parsers/log.parser.js';
import { sanitizeStructured, sanitizeLines } from './sanitizer/sanitizer.js';
import { diffStructured, diffLogs } from './diff/diff.service.js';

// Combina los conteos de auditoría del Archivo A y del Archivo B en un solo resumen
function mergeSummaries(a: SanitizeSummary, b: SanitizeSummary): SanitizeSummary {
  const byCategory: Record<string, number> = { ...a.byCategory };
  for (const [cat, count] of Object.entries(b.byCategory)) {
    byCategory[cat] = (byCategory[cat] || 0) + count;
  }
  return {
    totalRedacted: a.totalRedacted + b.totalRedacted,
    byCategory,
  };
}

// Resultado del servicio: o devuelve la comparación lista, o un error de sintaxis con detalle del archivo
export type CompareServiceResult =
  | { ok: true; data: CompareResponse }
  | { ok: false; file: 'A' | 'B'; error: { line?: number; message: string } };

/**
 * Orquesta todo el flujo de comparación en memoria RAM:
 * 1. Parsea ambos archivos según el formato elegido.
 * 2. Sanitiza secretos si 'sanitize' está activado (por defecto true).
 * 3. Ejecuta el motor Diff (comparando hashes SHA-256 en RAM para secretos) y devuelve el resultado limpio.
 */
export function compareContents(input: CompareRequest): CompareServiceResult {
  const { format, contentA, contentB, sanitize, customKeywords } = input;
  const emptySummary: SanitizeSummary = { totalRedacted: 0, byCategory: {} };

  // --- FLUJO 1: Archivos de logs (.log) ---
  if (format === 'log') {
    const parsedA = parseLog(contentA);
    if (!parsedA.ok) return { ok: false, file: 'A', error: parsedA.error };

    const parsedB = parseLog(contentB);
    if (!parsedB.ok) return { ok: false, file: 'B', error: parsedB.error };

    let linesA = parsedA.data;
    let linesB = parsedB.data;
    let summary = emptySummary;

    // Si la sanitización está activa, censuramos ANTES de calcular las diferencias
    if (sanitize) {
      const sanA = sanitizeLines(linesA, customKeywords);
      const sanB = sanitizeLines(linesB, customKeywords);
      linesA = sanA.sanitized;
      linesB = sanB.sanitized;
      summary = mergeSummaries(sanA.summary, sanB.summary);
    }

    const { diffs, stats } = diffLogs(linesA, linesB);
    return {
      ok: true,
      data: { format, sanitized: sanitize, sanitizeSummary: summary, stats, diffs },
    };
  }

  // --- FLUJO 2: Archivos estructurados (.env, JSON, YAML) ---
  const parser =
    format === 'env' ? parseEnv : format === 'json' ? parseJson : parseYaml;

  const parsedA = parser(contentA);
  if (!parsedA.ok) return { ok: false, file: 'A', error: parsedA.error };

  const parsedB = parser(contentB);
  if (!parsedB.ok) return { ok: false, file: 'B', error: parsedB.error };

  // Conservamos temporalmente los datos originales solo en RAM para la comparación de hashes
  const rawA: unknown = parsedA.data;
  const rawB: unknown = parsedB.data;
  let dataA: unknown = rawA;
  let dataB: unknown = rawB;
  let summary = emptySummary;

  // Sanitizamos ambos objetos en memoria antes de generar el diff
  if (sanitize) {
    const sanA = sanitizeStructured(rawA, customKeywords);
    const sanB = sanitizeStructured(rawB, customKeywords);
    dataA = sanA.sanitized;
    dataB = sanB.sanitized;
    summary = mergeSummaries(sanA.summary, sanB.summary);
  }

  // Pasamos los datos sanitizados como salida y los originales (solo si hubo sanitización) para hashes
  const { diffs, stats } = sanitize
    ? diffStructured(dataA, dataB, rawA, rawB)
    : diffStructured(dataA, dataB);

  return {
    ok: true,
    data: { format, sanitized: sanitize, sanitizeSummary: summary, stats, diffs },
  };
}