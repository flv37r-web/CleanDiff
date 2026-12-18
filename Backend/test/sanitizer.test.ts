import { describe, it, expect } from 'vitest';
import {
  sanitizeStructured,
  sanitizeLines,
} from '../src/services/sanitizer/sanitizer.js';

describe('Motor de Sanitización de Secretos (Paso 6)', () => {
  it('debe ocultar claves sensibles estándar en objetos (.env / JSON / YAML)', () => {
    const input = {
      PORT: '3001',
      DB_PASSWORD: 'super_secret_password_123',
      STRIPE_API_KEY: 'sk_live_999999',
    };

    const { sanitized, summary } = sanitizeStructured(input);

    expect(sanitized).toEqual({
      PORT: '3001',
      DB_PASSWORD: '[REDACTED_SECRET]',
      STRIPE_API_KEY: '[REDACTED_SECRET]',
    });
    expect(summary.totalRedacted).toBe(2);
    expect(summary.byCategory.SECRET).toBe(2);
  });

  it('debe detectar patrones peligrosos (JWT, AWS y Connection String) aunque la clave no sea sensible', () => {
    const input = {
      session: 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiYWRtaW4ifQ.signature123',
      cloud: 'AKIAIOSFODNN7EXAMPLE',
      db: 'postgres://admin:miClave123@localhost:5432/prod',
    };

    const { sanitized, summary } = sanitizeStructured(input);

    expect(sanitized).toEqual({
      session: '[REDACTED_JWT]',
      cloud: '[REDACTED_AWS_KEY]',
      db: '[REDACTED_CONNECTION_STRING]',
    });
    expect(summary.totalRedacted).toBe(3);
    expect(summary.byCategory.JWT).toBe(1);
    expect(summary.byCategory.AWS_KEY).toBe(1);
    expect(summary.byCategory.CONNECTION_STRING).toBe(1);
  });

  it('debe ocultar palabras clave personalizadas del usuario de forma segura (anti-ReDoS)', () => {
    const input = {
      CLAVE_SAT: 'RFC990101XYZ',
      'PIN[1]+CAJA': '4829',
      APP_NAME: 'CleanDiff',
    };

    // Probamos una palabra normal y otra con caracteres especiales de Regex
    const { sanitized, summary } = sanitizeStructured(input, [
      'CLAVE_SAT',
      'PIN[1]+CAJA',
    ]);

    expect(sanitized).toEqual({
      CLAVE_SAT: '[REDACTED_CUSTOM]',
      'PIN[1]+CAJA': '[REDACTED_CUSTOM]',
      APP_NAME: 'CleanDiff',
    });
    expect(summary.totalRedacted).toBe(2);
    expect(summary.byCategory.CUSTOM).toBe(2);
  });

  it('debe sanitizar tokens Bearer y palabras clave personalizadas dentro de líneas .log', () => {
    const logs = [
      '[INFO] Iniciando servidor en puerto 3001',
      '[AUTH] Header recibido: Bearer eyJ123.abc.xyz',
      '[DEBUG] Verificando CLAVE_SAT=998877 en memoria',
    ];

    const { sanitized, summary } = sanitizeLines(logs, ['CLAVE_SAT']);

    expect(sanitized[0]).toBe('[INFO] Iniciando servidor en puerto 3001');
    expect(sanitized[1]).toBe('[AUTH] Header recibido: Bearer [REDACTED_BEARER_TOKEN]');
    expect(sanitized[2]).toBe('[DEBUG] Verificando CLAVE_SAT=[REDACTED_CUSTOM] en memoria');
    expect(summary.totalRedacted).toBe(2);
  });
});