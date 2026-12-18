import { Request, Response } from 'express';
import { exportSchema } from '../schemas/export.schema.js';
import { compareContents } from '../services/compare.service.js';
import {
  generateMarkdownReport,
  generateTextReport,
} from '../services/export/export.service.js';

/**
 * Controlador de POST /api/export.
 * Ejecuta la comparación forzando sanitize: true y devuelve un archivo .md o .txt descargable desde RAM.
 */
export function handleExport(req: Request, res: Response): void {
  // Extraemos archivos subidos en memoria RAM si la petición llegó como multipart/form-data
  const files = req.files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;

  const contentA = files?.fileA?.[0]
    ? files.fileA[0].buffer.toString('utf-8')
    : req.body?.contentA;

  const contentB = files?.fileB?.[0]
    ? files.fileB[0].buffer.toString('utf-8')
    : req.body?.contentB;

  // Normalizamos customKeywords si llegó como texto en form-data
  let customKeywords = req.body?.customKeywords;
  if (typeof customKeywords === 'string') {
    try {
      const parsed = JSON.parse(customKeywords);
      customKeywords = Array.isArray(parsed) ? parsed : [];
    } catch {
      customKeywords = customKeywords
        .split(',')
        .map((k: string) => k.trim())
        .filter(Boolean);
    }
  }

  // Validamos los datos de entrada con Zod
  const validation = exportSchema.safeParse({
    format: req.body?.format,
    exportFormat: req.body?.exportFormat,
    contentA,
    contentB,
    customKeywords,
  });

  if (!validation.success) {
    res.status(400).json({
      error: 'Datos de entrada inválidos para exportación.',
      details: validation.error.issues,
    });
    return;
  }

  const { format, exportFormat, customKeywords: validKeywords } = validation.data;

  // Seguridad crítica: forzamos sanitize: true SIEMPRE al exportar un reporte
  const comparison = compareContents({
    format,
    contentA: validation.data.contentA,
    contentB: validation.data.contentB,
    sanitize: true,
    customKeywords: validKeywords,
  });

  if (!comparison.ok) {
    res.status(422).json({
      error: `Error de sintaxis en el Archivo ${comparison.file}.`,
      file: comparison.file,
      line: comparison.error.line,
      message: comparison.error.message,
    });
    return;
  }

  // Generamos el contenido del reporte según el formato solicitado (.md o .txt)
  const isMarkdown = exportFormat === 'md';
  const reportContent = isMarkdown
    ? generateMarkdownReport(comparison.data)
    : generateTextReport(comparison.data);

  const mimeType = isMarkdown
    ? 'text/markdown; charset=utf-8'
    : 'text/plain; charset=utf-8';
  const fileName = `cleandiff-report.${exportFormat}`;

  // Enviamos encabezados de descarga y el contenido generado en memoria RAM
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.status(200).send(reportContent);
}