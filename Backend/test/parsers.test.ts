import { describe, it, expect } from 'vitest';
import { parseJson } from '../src/services/parsers/json.parser.js';
import { parseYaml } from '../src/services/parsers/yaml.parser.js';
import { parseEnv } from '../src/services/parsers/env.parser.js';
import { parseLog } from '../src/services/parsers/log.parser.js';

describe('Parsers de archivos (Paso 5)', () => {
  // --- Pruebas de JSON ---
  it('parseJson debe parsear un JSON válido correctamente', () => {
    const res = parseJson('{"port": 3001, "env": "dev"}');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ port: 3001, env: 'dev' });
    }
  });

  it('parseJson debe reportar error cuando el JSON tiene sintaxis inválida', () => {
    const res = parseJson('{"port": 3001,}'); // Coma extra inválida en JSON
    expect(res.ok).toBe(false);
  });

  // --- Pruebas de YAML ---
  it('parseYaml debe parsear un YAML válido correctamente', () => {
    const yamlText = 'server:\n  port: 3001\n  debug: true';
    const res = parseYaml(yamlText);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ server: { port: 3001, debug: true } });
    }
  });

  it('parseYaml debe reportar la línea exacta cuando hay error de sintaxis', () => {
    const brokenYaml = 'server:\n  port: 3001\n\tdebug: [sin_cerrar';
    const res = parseYaml(brokenYaml);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.line).toBeDefined();
    }
  });

  // --- Pruebas de .env ---
  it('parseEnv debe leer variables, ignorar comentarios y conservar signos = en el valor', () => {
    const envText = '# Comentario\nPORT=3001\nTOKEN="abc=123=="\n';
    const res = parseEnv(envText);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({ PORT: '3001', TOKEN: 'abc=123==' });
    }
  });

  it('parseEnv debe reportar la línea exacta si falta el signo =', () => {
    const brokenEnv = 'PORT=3001\nLINEA_SIN_IGUAL\nHOST=localhost';
    const res = parseEnv(brokenEnv);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.line).toBe(2);
    }
  });

  // --- Pruebas de .log ---
  it('parseLog debe normalizar saltos de línea y devolver un arreglo de líneas', () => {
    const logText = '[INFO] Inicio\r\n[ERROR] Fallo de conexión';
    const res = parseLog(logText);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual(['[INFO] Inicio', '[ERROR] Fallo de conexión']);
    }
  });
});