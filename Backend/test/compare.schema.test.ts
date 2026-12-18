// Importamos las utilidades de Vitest
import { describe, it, expect } from 'vitest';
// Importamos el esquema de Zod que acabamos de crear
import { compareSchema } from '../src/schemas/compare.schema.js';

describe('Validación con Zod (compareSchema)', () => {
  it('debe aceptar una petición válida y asignar valores por defecto', () => {
    // Enviamos solo los campos obligatorios para comprobar que sanitize y customKeywords toman su valor por defecto
    const result = compareSchema.safeParse({
      format: 'env',
      contentA: 'PORT=3000',
      contentB: 'PORT=3001',
    });

    // Verificamos que la validación haya pasado
    expect(result.success).toBe(true);
    if (result.success) {
      // Confirmamos que sanitize quedó en true por defecto y customKeywords en arreglo vacío
      expect(result.data.sanitize).toBe(true);
      expect(result.data.customKeywords).toEqual([]);
    }
  });

  it('debe rechazar un formato de archivo no soportado', () => {
    // Intentamos enviar 'xml', que no está en nuestra lista permitida
    const result = compareSchema.safeParse({
      format: 'xml',
      contentA: '<a/>',
      contentB: '<b/>',
    });

    // La validación debe fallar
    expect(result.success).toBe(false);
  });

  it('debe rechazar más de 20 palabras clave personalizadas', () => {
    // Creamos un arreglo con 21 palabras para probar el límite máximo
    const tooManyKeywords = Array.from({ length: 21 }, (_, i) => `KEY_${i}`);

    const result = compareSchema.safeParse({
      format: 'json',
      contentA: '{}',
      contentB: '{}',
      customKeywords: tooManyKeywords,
    });

    // La validación debe fallar por exceder el máximo de 20
    expect(result.success).toBe(false);
  });
});