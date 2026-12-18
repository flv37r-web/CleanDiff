import { CompareResponse, DiffItem } from '../../types/index.js';

// Convierte cualquier valor (string, number, object, undefined) a texto legible para el reporte
function formatValue(value: unknown): string {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

// Formatea una línea individual de diferencia con su símbolo clásico (+, -, ~, =)
function formatDiffLine(item: DiffItem): string {
  const prefix = item.key ? `${item.key}: ` : '';

  switch (item.status) {
    case 'added':
      return `+ ${prefix}${formatValue(item.newValue)}`;
    case 'removed':
      return `- ${prefix}${formatValue(item.oldValue)}`;
    case 'modified':
      return `~ ${prefix}${formatValue(item.oldValue)}  -->  ${formatValue(item.newValue)}`;
    case 'unchanged':
      return `  ${prefix}${formatValue(item.oldValue)}`;
  }
}

/**
 * Genera un reporte técnico en formato Markdown (.md) a partir de una comparación ya sanitizada.
 */
export function generateMarkdownReport(result: CompareResponse): string {
  const timestamp = new Date().toISOString();

  // Construimos el detalle de categorías sanitizadas (ej. "SECRET: 2, JWT: 1")
  const categories = Object.entries(result.sanitizeSummary.byCategory)
    .map(([cat, count]) => `- **${cat}:** ${count}`)
    .join('\n');

  // Filtramos las líneas de diferencias para mostrarlas dentro de un bloque de código diff
  const diffLines = result.diffs.map(formatDiffLine).join('\n');

  return [
    '# Reporte de Comparación — CleanDiff',
    '',
    `- **Fecha (UTC):** ${timestamp}`,
    `- **Formato analizado:** \`${result.format}\``,
    `- **Sanitización automática:** ACTIVADA`,
    `- **Secretos protegidos:** ${result.sanitizeSummary.totalRedacted}`,
    '',
    '## Resumen de Cambios',
    '',
    '| Estado | Cantidad |',
    '| :--- | :---: |',
    `| Agregados (+) | ${result.stats.added} |`,
    `| Eliminados (-) | ${result.stats.removed} |`,
    `| Modificados (~) | ${result.stats.modified} |`,
    `| Sin cambios | ${result.stats.unchanged} |`,
    '',
    ...(categories
      ? ['## Auditoría de Secretos Redactados', '', categories, '']
      : []),
    '## Detalle de Diferencias',
    '',
    '```diff',
    diffLines || '(Sin contenido)',
    '```',
    '',
  ].join('\n');
}

/**
 * Genera un reporte limpio en formato texto plano (.txt) a partir de una comparación ya sanitizada.
 */
export function generateTextReport(result: CompareResponse): string {
  const timestamp = new Date().toISOString();

  const categories = Object.entries(result.sanitizeSummary.byCategory)
    .map(([cat, count]) => `  - ${cat}: ${count}`)
    .join('\n');

  const diffLines = result.diffs.map(formatDiffLine).join('\n');

  return [
    '============================================================',
    'REPORTE DE COMPARACION - CLEANDIFF',
    '============================================================',
    `Fecha (UTC):            ${timestamp}`,
    `Formato analizado:      ${result.format}`,
    `Sanitizacion:           ACTIVADA`,
    `Secretos protegidos:    ${result.sanitizeSummary.totalRedacted}`,
    '',
    '--- RESUMEN DE CAMBIOS ---',
    `Agregados (+):   ${result.stats.added}`,
    `Eliminados (-):  ${result.stats.removed}`,
    `Modificados (~): ${result.stats.modified}`,
    `Sin cambios:     ${result.stats.unchanged}`,
    '',
    ...(categories
      ? ['--- AUDITORIA DE SECRETOS REDACTADOS ---', categories, '']
      : []),
    '--- DETALLE DE DIFERENCIAS ---',
    diffLines || '(Sin contenido)',
    '',
  ].join('\n');
}