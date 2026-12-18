// Interfaz que define la estructura de cada regla de detección por patrón (Regex)
export interface SecretPattern {
  category: string;    // Nombre de la categoría para el conteo de auditoría (ej. 'JWT')
  regex: RegExp;       // Expresión regular que busca el patrón en el texto
  replacement: string; // Texto seguro que reemplazará al secreto encontrado
}

// Capa 1: Fragmentos de nombres de clave que siempre consideramos sensibles
// Se comparan en mayúsculas para detectar variantes como 'db_password', 'Password', 'API_KEY', etc.
export const SENSITIVE_KEY_NAMES: string[] = [
  'PASSWORD',
  'PASSWD',
  'SECRET',
  'TOKEN',
  'API_KEY',
  'APIKEY',
  'PRIVATE_KEY',
  'ACCESS_KEY',
  'CREDENTIAL',
  'AUTH_KEY',
];

// Capa 3: Patrones de valor que detectan secretos sin importar cómo se llame la variable
export const VALUE_PATTERNS: SecretPattern[] = [
  {
    // Detecta bloques completos de llaves privadas PEM (RSA, EC, OPENSSH, etc.)
    category: 'PRIVATE_KEY',
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    replacement: '[REDACTED_PRIVATE_KEY]',
  },
  {
    // Detecta tokens JWT (tres segmentos en Base64URL separados por puntos, empezando con eyJ)
    category: 'JWT',
    regex: /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
    replacement: '[REDACTED_JWT]',
  },
  {
    // Detecta AWS Access Key IDs estándar (empiezan con AKIA seguidos de 16 caracteres alfanuméricos)
    category: 'AWS_KEY',
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    replacement: '[REDACTED_AWS_KEY]',
  },
  {
    // Detecta URLs de bases de datos o colas con usuario y contraseña incrustados (ej. postgres://user:pass@host)
    category: 'CONNECTION_STRING',
    regex: /\b(?:postgres|postgresql|mysql|mongodb|mongodb\+srv|redis|amqp):\/\/[^:\s]+:[^@\s]+@[^\s"']+/gi,
    replacement: '[REDACTED_CONNECTION_STRING]',
  },
  {
    // Detecta encabezados o logs con tokens de tipo Bearer
    category: 'BEARER_TOKEN',
    regex: /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    replacement: 'Bearer [REDACTED_BEARER_TOKEN]',
  },
];

/**
 * Escapa caracteres especiales de expresiones regulares en una cadena de texto.
 * Esto garantiza que las palabras clave personalizadas del usuario se traten
 * siempre como texto literal seguro y nunca puedan provocar un ataque ReDoS.
 */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}