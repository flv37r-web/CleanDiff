import { ParseResult } from '../../types/index.js';

/**
 * Lee un archivo .env línea por línea y devuelve un diccionario { CLAVE: VALOR }.
 * Ignora líneas vacías y comentarios (#), y reporta el número exacto de línea si alguna está rota.
 */
export function parseEnv(content: string): ParseResult<Record<string, string>> {
  const result: Record<string, string> = {};

  // Dividimos el texto en líneas soportando saltos de Windows (\r\n) y Linux/Mac (\n)
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const trimmed = lines[i].trim();

    // Ignoramos líneas en blanco y comentarios que empiezan con '#'
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    // Buscamos el primer signo '=' (usamos indexOf para no romper valores que contengan '=' como base64 o URLs)
    const equalIndex = trimmed.indexOf('=');
    if (equalIndex === -1) {
      return {
        ok: false,
        error: {
          line: lineNumber,
          message: `Formato inválido en línea ${lineNumber}: se esperaba CLAVE=VALOR.`,
        },
      };
    }

    // Separamos la clave (izquierda del '=') y el valor (derecha del '=')
    const key = trimmed.slice(0, equalIndex).trim();
    let value = trimmed.slice(equalIndex + 1).trim();

    // Validamos que exista un nombre de variable antes del '='
    if (!key) {
      return {
        ok: false,
        error: {
          line: lineNumber,
          message: `Nombre de variable vacío en línea ${lineNumber}.`,
        },
      };
    }

    // Si el valor está rodeado por comillas dobles o simples, se las quitamos para obtener el valor real
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    result[key] = value;
  }

  return { ok: true, data: result };
}