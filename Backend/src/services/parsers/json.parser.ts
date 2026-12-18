// Importamos nuestro tipo uniforme de resultado desde types/index.ts
import { ParseResult } from '../../types/index.js';

/**
 * Valida y convierte un texto JSON en un objeto/valor de JavaScript.
 * Si el JSON está roto (ej. falta una coma o llave), captura el error sin tumbar el servidor.
 */
export function parseJson(content: string): ParseResult<unknown> {
  // Si el archivo viene completamente vacío o solo con espacios, devolvemos error claro
  if (!content.trim()) {
    return {
      ok: false,
      error: { message: 'El archivo JSON está vacío.' },
    };
  }

  try {
    // Intentamos parsear el texto con el motor nativo de JavaScript
    const data: unknown = JSON.parse(content);
    return { ok: true, data };
  } catch (err) {
    // Extraemos el mensaje exacto del error de sintaxis de forma segura en TypeScript estricto
    const message =
      err instanceof Error ? err.message : 'Error de sintaxis en el archivo JSON.';

    return {
      ok: false,
      error: { message },
    };
  }
}