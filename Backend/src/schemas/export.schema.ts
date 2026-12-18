// Importamos Zod para validar la petición de exportación
import { z } from 'zod';

// Esquema de validación para POST /api/export
export const exportSchema = z.object({
  // Formato de los archivos originales que se van a comparar
  format: z.enum(['env', 'json', 'yaml', 'log']),

  // Formato deseado para el reporte descargable: Markdown ('md') o texto plano ('txt')
  exportFormat: z.enum(['md', 'txt']).default('md'),

  // Contenidos del Archivo A y Archivo B
  contentA: z.string(),
  contentB: z.string(),

  // Palabras clave personalizadas opcionales (mismas reglas de seguridad que en /api/compare)
  customKeywords: z
    .array(z.string().trim().min(2).max(50))
    .max(20)
    .default([]),
});