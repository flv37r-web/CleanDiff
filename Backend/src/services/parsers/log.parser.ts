import { ParseResult } from '../../types/index.js';

/**
 * Normaliza un archivo de logs y devuelve sus líneas en un arreglo ordenado.
 * Los logs son texto secuencial, por lo que no requieren validación de sintaxis estricta.
 */
export function parseLog(content: string): ParseResult<string[]> {
  // Si el archivo está vacío, devolvemos un arreglo vacío válido
  if (!content) {
    return { ok: true, data: [] };
  }

  // Normalizamos los saltos de línea (\r\n -> \n) y separamos línea por línea
  const lines = content.replace(/\r\n/g, '\n').split('\n');

  return { ok: true, data: lines };
}