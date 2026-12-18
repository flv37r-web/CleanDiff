// Importamos las funciones de Vitest para organizar y validar nuestras pruebas:
// - describe: agrupa pruebas relacionadas en un bloque
// - it: define un caso de prueba individual
// - expect: verifica que el resultado obtenido sea igual al esperado
import { describe, it, expect } from 'vitest';

// Importamos Supertest para simular peticiones HTTP contra nuestra app de Express en memoria
import request from 'supertest';

// Importamos nuestra instancia de Express (sin levantar ningún puerto real)
import app from '../src/app.js';

// Agrupamos las pruebas relacionadas con la ruta de salud del servidor
describe('GET /api/health', () => {
  // Definimos la prueba específica (es async porque una petición HTTP toma un momento en responder)
  it('debe responder con código 200 y el estado ok del servicio', async () => {
    // 1. Acción: simulamos una petición GET a /api/health usando Supertest
    const response = await request(app).get('/api/health');

    // 2. Verificaciones (Assertions): comprobamos que la respuesta cumpla el contrato esperado
    // Verificamos que el código de estado HTTP sea 200 (OK)
    expect(response.status).toBe(200);

    // Verificamos que el JSON devuelto tenga status: 'ok' y el nombre correcto del servicio
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('cleandiff-backend');

    // Verificamos que la propiedad timestamp exista y sea un texto (string)
    expect(typeof response.body.timestamp).toBe('string');
  });
});