import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('POST /api/export (Paso 8 - Exportación sanitizada)', () => {
  it('debe generar un reporte Markdown (.md) descargable y sin exponer secretos', async () => {
    const res = await request(app).post('/api/export').send({
      format: 'env',
      exportFormat: 'md',
      contentA: 'PORT=3000\nDB_PASSWORD=secreto_real_A',
      contentB: 'PORT=3001\nDB_PASSWORD=secreto_real_B',
    });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/markdown');
    expect(res.headers['content-disposition']).toContain('cleandiff-report.md');
    // Verificamos estructura del reporte Markdown
    expect(res.text).toContain('# Reporte de Comparación — CleanDiff');
    expect(res.text).toContain('[REDACTED_SECRET]');
    // Garantía crítica: las contraseñas reales nunca deben aparecer en el archivo descargado
    expect(res.text).not.toContain('secreto_real_A');
    expect(res.text).not.toContain('secreto_real_B');
  });

  it('debe generar un reporte en texto plano (.txt) con encabezados correctos', async () => {
    const res = await request(app).post('/api/export').send({
      format: 'json',
      exportFormat: 'txt',
      contentA: '{"env": "dev", "apiKey": "key_123"}',
      contentB: '{"env": "prod", "apiKey": "key_456"}',
    });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.headers['content-disposition']).toContain('cleandiff-report.txt');
    expect(res.text).toContain('REPORTE DE COMPARACION - CLEANDIFF');
    expect(res.text).not.toContain('key_123');
    expect(res.text).not.toContain('key_456');
  });

  it('debe rechazar con 400 un formato de exportación no soportado', async () => {
    const res = await request(app).post('/api/export').send({
      format: 'env',
      exportFormat: 'pdf', // No soportado en el MVP
      contentA: 'A=1',
      contentB: 'A=2',
    });

    expect(res.status).toBe(400);
  });
});