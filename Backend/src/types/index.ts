// Definimos los únicos 4 formatos de archivo que nuestra aplicación soporta
export type SupportedFormat = 'env' | 'json' | 'yaml' | 'log';

// Resultado uniforme que devolverán TODOS nuestros parsers (.env, JSON, YAML y .log)
// Usamos un tipo genérico <T> para que sirva tanto para objetos (JSON/YAML) como para listas de líneas (.log)
export type ParseResult<T> =
  | { ok: true; data: T } // Si el archivo está bien escrito, devuelve los datos procesados
  | { ok: false; error: { line?: number; message: string } }; // Si está roto, devuelve la línea (si aplica) y el motivo

// Resumen de auditoría que generará el motor de sanitización
// Sirve para mostrar en la pantalla cuántos secretos se protegieron sin revelar sus valores
export interface SanitizeSummary {
  totalRedacted: number; // Cantidad total de secretos tapados
  byCategory: Record<string, number>; // Conteo por categoría, ej: { JWT: 1, PASSWORD: 2, CUSTOM: 1 }
}

// Estructura limpia y normalizada de una petición de comparación
export interface CompareRequest {
  format: SupportedFormat;
  contentA: string; // Contenido del Archivo A (ya sea subido o pegado)
  contentB: string; // Contenido del Archivo B (ya sea subido o pegado)
  sanitize: boolean; // Si está en true (por defecto), oculta secretos antes de responder
  customKeywords: string[]; // Palabras clave extra en texto plano definidas por el usuario
}

// Estado posible de cada elemento comparado entre el Archivo A y el Archivo B
export type DiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';

// Representa una diferencia individual (una clave en .env/JSON/YAML o una línea en .log)
export interface DiffItem {
  key?: string;       // Nombre de la variable o ruta (ej. 'DB_PORT' o 'server.host')
  status: DiffStatus; // Tipo de cambio detectado
  oldValue?: unknown; // Valor en el Archivo A (presente en 'removed', 'modified' o 'unchanged')
  newValue?: unknown; // Valor en el Archivo B (presente en 'added', 'modified' o 'unchanged')
}

// Estadísticas rápidas para mostrar badges en la interfaz (ej. "+2 agregados, -1 eliminado")
export interface DiffStats {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
}

// Respuesta final que devolverá POST /api/compare al frontend
export interface CompareResponse {
  format: SupportedFormat;
  sanitized: boolean;              // Indica si la sanitización estuvo activa
  sanitizeSummary: SanitizeSummary; // Auditoría de secretos ocultados (suma de Archivo A + Archivo B)
  stats: DiffStats;                // Conteo de diferencias
  diffs: DiffItem[];               // Lista detallada de cambios listos para renderizar
}