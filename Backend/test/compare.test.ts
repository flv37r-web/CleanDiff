import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('POST /api/compare (Paso 7 - Integración)', () => {
  it('debe comparar dos archivos .env, detectar cambio en secreto por hash y sanitizar automáticamente', async () => {
    const res = await request(app).post('/api/compare').send({
      format: 'env',
      contentA: 'PORT=3000\nDB_PASSWORD=vieja_clave\nDEBUG=true',
      contentB: 'PORT=3001\nDB_PASSWORD=nueva_clave\nNEW_FLAG=on',
    });

    expect(res.status).toBe(200);
    expect(res.body.sanitized).toBe(true);
    // Ambas contraseñas (en A y B) deben haberse sanitizado (total 2)
    expect(res.body.sanitizeSummary.totalRedacted).toBe(2);
    // Verificamos que el secreto real NUNCA aparezca en la respuesta
    expect(JSON.stringify(res.body)).not.toContain('vieja_clave');
    expect(JSON.stringify(res.body)).not.toContain('nueva_clave');
    // PORT y DB_PASSWORD cambiaron (modified: 2), DEBUG eliminado (1), NEW_FLAG agregado (1)
    expect(res.body.stats).toEqual({
      added: 1,
      removed: 1,
      modified: 2,
      unchanged: 0,
    });
  });

  it('debe distinguir mediante hash SHA-256 un secreto modificado de un secreto sin cambios sin revelar valores', async () => {
    const res = await request(app).post('/api/compare').send({
      format: 'env',
      contentA: 'DB_PASSWORD=clave_v1\nAPI_KEY=misma_llave_999',
      contentB: 'DB_PASSWORD=clave_v2\nAPI_KEY=misma_llave_999',
    });

    expect(res.status).toBe(200);
    const dbPassDiff = res.body.diffs.find(
      (d: { key?: string }) => d.key === 'DB_PASSWORD'
    );
    const apiKeyDiff = res.body.diffs.find(
      (d: { key?: string }) => d.key === 'API_KEY'
    );

    // DB_PASSWORD cambió de valor -> debe marcarse como 'modified' pero mostrando solo [REDACTED_SECRET]
    expect(dbPassDiff).toEqual({
      key: 'DB_PASSWORD',
      status: 'modified',
      oldValue: '[REDACTED_SECRET]',
      newValue: '[REDACTED_SECRET]',
    });

    // API_KEY conservó exactamente el mismo valor -> debe marcarse como 'unchanged'
    expect(apiKeyDiff).toEqual({
      key: 'API_KEY',
      status: 'unchanged',
      oldValue: '[REDACTED_SECRET]',
      newValue: '[REDACTED_SECRET]',
    });

    // Cero fugas de los valores originales
    expect(JSON.stringify(res.body)).not.toContain('clave_v1');
    expect(JSON.stringify(res.body)).not.toContain('clave_v2');
    expect(JSON.stringify(res.body)).not.toContain('misma_llave_999');
  });

  it('debe aceptar archivos reales subidos por multipart/form-data directo en RAM', async () => {
    const fileA = Buffer.from('{"app": "cleandiff", "token": "abc123"}');
    const fileB = Buffer.from('{"app": "cleandiff", "token": "xyz789", "version": 2}');

    const res = await request(app)
      .post('/api/compare')
      .field('format', 'json')
      .attach('fileA', fileA, 'a.json')
      .attach('fileB', fileB, 'b.json');

    expect(res.status).toBe(200);
    expect(res.body.stats.added).toBe(1);
    expect(res.body.stats.modified).toBe(1);
    expect(res.body.sanitizeSummary.totalRedacted).toBe(2);
    expect(JSON.stringify(res.body)).not.toContain('abc123');
    expect(JSON.stringify(res.body)).not.toContain('xyz789');
  });

  it('debe responder 422 cuando uno de los archivos tiene error de sintaxis', async () => {
    const res = await request(app).post('/api/compare').send({
      format: 'json',
      contentA: '{"ok": true}',
      contentB: '{"roto": }', // JSON inválido
    });

    expect(res.status).toBe(422);
    expect(res.body.file).toBe('B');
  });
});