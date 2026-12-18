// Importamos Zod para validar datos reales en tiempo de ejecución
import { z } from 'zod';

// Esquema de validación para las peticiones de comparación
export const compareSchema = z.object({
  // Solo aceptamos estos 4 valores exactos; cualquier otro (ej. 'xml' o 'txt') será rechazado
  format: z.enum(['env', 'json', 'yaml', 'log']),

  // Los contenidos A y B deben ser texto; permitimos string vacío por si comparan contra un archivo nuevo
  contentA: z.string(),
  contentB: z.string(),

  // La sanitización es booleana y viene activada (true) por defecto por seguridad
  sanitize: z.boolean().default(true),

  // Palabras clave personalizadas:
  // - Debe ser un arreglo de textos
  // - Cada palabra debe tener entre 2 y 50 caracteres (evita cadenas vacías o textos gigantes)
  // - Máximo 20 palabras por petición para mantener el rendimiento controlado
  // - Si el usuario no envía nada, por defecto es un arreglo vacío []
  customKeywords: z
    .array(z.string().trim().min(2).max(50))
    .max(20)
    .default([]),
});