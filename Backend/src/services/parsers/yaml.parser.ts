// Importamos las funciones específicas de js-yaml por nombre (named imports)
// Esto evita que 'yaml' quede undefined en proyectos con "type": "module"
import { load, JSON_SCHEMA, YAMLException } from 'js-yaml';
// Importamos nuestro tipo uniforme de resultado desde types/index.ts
import { ParseResult } from '../../types/index.js';

/**
 * Valida y convierte un texto YAML en un objeto de JavaScript.
 * Usa JSON_SCHEMA para permitir únicamente datos puros y bloquear etiquetas peligrosas.
 */
export function parseYaml(content: string): ParseResult<unknown> {
  // Si el archivo viene vacío o solo con espacios, devolvemos un error claro
  if (!content.trim()) {
    return {
      ok: false,
      error: { message: 'El archivo YAML está vacío.' },
    };
  }

  try {
    // load() con JSON_SCHEMA evita la deserialización de tipos arbitrarios inseguros
    const data: unknown = load(content, { schema: JSON_SCHEMA });
    return { ok: true, data };
  } catch (err) {
    // Si es un error propio de js-yaml, extraemos la línea exacta donde falló la indentación
    if (err instanceof YAMLException) {
      return {
        ok: false,
        error: {
          // js-yaml cuenta las líneas desde 0, así que sumamos 1 para mostrar la línea real
          line: err.mark ? err.mark.line + 1 : undefined,
          message: err.reason || 'Error de sintaxis en el archivo YAML.',
        },
      };
    }

    return {
      ok: false,
      error: { message: 'Error desconocido al procesar el archivo YAML.' },
    };
  }
}