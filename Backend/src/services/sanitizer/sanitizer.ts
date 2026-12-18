import { SanitizeSummary } from '../../types/index.js';
import {
  SENSITIVE_KEY_NAMES,
  VALUE_PATTERNS,
  escapeRegExp,
} from './patterns.js';

// Función auxiliar para registrar un secreto encontrado dentro del resumen de auditoría
function recordRedaction(summary: SanitizeSummary, category: string, count = 1): void {
  summary.totalRedacted += count;
  summary.byCategory[category] = (summary.byCategory[category] || 0) + count;
}

// Revisa si el nombre de una clave coincide con alguna palabra personalizada del usuario
function matchesCustomKeyword(key: string, customKeywords: string[]): boolean {
  const upperKey = key.toUpperCase();
  return customKeywords.some((kw) => {
    const clean = kw.trim().toUpperCase();
    return clean.length > 0 && upperKey.includes(clean);
  });
}

// Revisa si el nombre de una clave coincide con nuestra lista estándar de claves sensibles
function matchesSensitiveKey(key: string): boolean {
  const upperKey = key.toUpperCase();
  return SENSITIVE_KEY_NAMES.some((sensitive) => upperKey.includes(sensitive));
}

/**
 * Sanitiza un texto libre (un valor individual o una línea de .log).
 * Aplica los patrones Regex de valor y también busca asignaciones con palabras clave personalizadas.
 */
function sanitizeStringValue(
  value: string,
  customKeywords: string[],
  summary: SanitizeSummary
): string {
  let result = value;

  // 1. Aplicamos cada patrón Regex del catálogo (JWT, AWS, URLs, Bearer, Private Keys)
  for (const pattern of VALUE_PATTERNS) {
    // Contamos cuántas coincidencias hay antes de reemplazar para actualizar la auditoría
    const matches = result.match(pattern.regex);
    if (matches && matches.length > 0) {
      recordRedaction(summary, pattern.category, matches.length);
      result = result.replace(pattern.regex, pattern.replacement);
    }
  }

  // 2. Si hay palabras clave personalizadas, buscamos asignaciones tipo "MI_CLAVE=valor" o "MI_CLAVE: valor" en texto libre
  for (const keyword of customKeywords) {
    const clean = keyword.trim();
    if (!clean) continue;

    // Escapamos la palabra para que caracteres como '[' o '+' no rompan la Regex ni causen ReDoS
    const escaped = escapeRegExp(clean);
    const customAssignRegex = new RegExp(`(${escaped}\\s*[:=]\\s*)([^\\s,"'\\]]+)`, 'gi');

    const matches = result.match(customAssignRegex);
    if (matches && matches.length > 0) {
      recordRedaction(summary, 'CUSTOM', matches.length);
      result = result.replace(customAssignRegex, '$1[REDACTED_CUSTOM]');
    }
  }

  return result;
}

/**
 * Recorre recursivamente cualquier estructura (.env, JSON o YAML) y oculta todos los secretos.
 * Devuelve una copia nueva y limpia sin modificar el objeto original.
 */
export function sanitizeStructured(
  data: unknown,
  customKeywords: string[] = []
): { sanitized: unknown; summary: SanitizeSummary } {
  const summary: SanitizeSummary = { totalRedacted: 0, byCategory: {} };

  function walk(node: unknown): unknown {
    // Si es un texto suelto, le aplicamos los patrones de valor
    if (typeof node === 'string') {
      return sanitizeStringValue(node, customKeywords, summary);
    }

    // Si es un arreglo, recorremos cada elemento recursivamente
    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }

    // Si es un objeto (diccionario .env, objeto JSON o YAML)
    if (node !== null && typeof node === 'object') {
      const cleanObj: Record<string, unknown> = {};

      for (const [key, value] of Object.entries(node)) {
        // Prioridad 1: ¿La clave coincide con una palabra personalizada del usuario?
        if (matchesCustomKeyword(key, customKeywords)) {
          recordRedaction(summary, 'CUSTOM');
          cleanObj[key] = '[REDACTED_CUSTOM]';
          continue;
        }

        // Prioridad 2: ¿La clave coincide con una clave sensible estándar (PASSWORD, SECRET, etc.)?
        // Solo censuramos directamente si el valor es primitivo (string/number); si es un objeto anidado, entramos a revisarlo
        if (matchesSensitiveKey(key) && (typeof value !== 'object' || value === null)) {
          recordRedaction(summary, 'SECRET');
          cleanObj[key] = '[REDACTED_SECRET]';
          continue;
        }

        // Prioridad 3: Seguimos recorriendo el valor (puede ser un objeto anidado o un texto con un JWT/URL)
        cleanObj[key] = walk(value);
      }

      return cleanObj;
    }

    // Números, booleanos o null que no estén bajo una clave sensible se devuelven tal cual
    return node;
  }

  const sanitized = walk(data);
  return { sanitized, summary };
}

/**
 * Sanitiza un arreglo de líneas proveniente de un archivo .log.
 */
export function sanitizeLines(
  lines: string[],
  customKeywords: string[] = []
): { sanitized: string[]; summary: SanitizeSummary } {
  const summary: SanitizeSummary = { totalRedacted: 0, byCategory: {} };

  const sanitized = lines.map((line) =>
    sanitizeStringValue(line, customKeywords, summary)
  );

  return { sanitized, summary };
}