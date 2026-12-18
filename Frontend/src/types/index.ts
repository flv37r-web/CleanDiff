// Formatos de archivo soportados por el backend de CleanDiff
export type SupportedFormat = 'env' | 'json' | 'yaml' | 'log';

// Formatos disponibles para descargar reportes limpios
export type ExportFormat = 'md' | 'txt';

// Estado posible de cada línea o clave comparada entre Archivo A y Archivo B
export type DiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';

// Resumen de auditoría de secretos redactados por el backend
export interface SanitizeSummary {
  totalRedacted: number;              // Cantidad total de secretos protegidos
  byCategory: Record<string, number>; // Desglose por tipo (ej. { SECRET: 2, JWT: 1 })
}

// Representa una diferencia individual (clave en .env/JSON/YAML o línea en .log)
export interface DiffItem {
  key?: string;       // Ruta o nombre de variable (ausente en archivos .log)
  status: DiffStatus; // Tipo de cambio detectado
  oldValue?: unknown; // Valor en Archivo A
  newValue?: unknown; // Valor en Archivo B
}

// Contadores rápidos para mostrar en la barra de resumen del visor
export interface DiffStats {
  added: number;
  removed: number;
  modified: number;
  unchanged: number;
}

// Respuesta exacta que devuelve POST /api/compare
export interface CompareResponse {
  format: SupportedFormat;
  sanitized: boolean;
  sanitizeSummary: SanitizeSummary;
  stats: DiffStats;
  diffs: DiffItem[];
}

// Datos que enviamos desde el formulario al servicio HTTP
export interface ComparePayload {
  format: SupportedFormat;
  contentA: string;
  contentB: string;
  fileA?: File | null;      // Opcional: si el usuario subió un archivo real A
  fileB?: File | null;      // Opcional: si el usuario subió un archivo real B
  sanitize: boolean;        // Activado por defecto (true)
  customKeywords: string[]; // Palabras clave personalizadas (máx. 20)
}

// Estructura uniforme para mostrar errores HTTP (400, 413, 422 o red) en pantalla
export interface ApiErrorInfo {
  status: number;        // Código HTTP (0 si el backend está apagado)
  title: string;         // Mensaje principal del error
  file?: 'A' | 'B';      // Archivo donde falló la sintaxis (si es 422)
  line?: number;         // Línea exacta del error (si el parser la detectó)
  detail?: string;       // Motivo técnico del fallo
}

// Registro guardado en localStorage (SOLO contiene la respuesta ya sanitizada)
export interface HistoryEntry {
  id: string;
  timestamp: string;
  format: SupportedFormat;
  result: CompareResponse;
}