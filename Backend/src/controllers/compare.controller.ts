import { Request, Response } from 'express';
import { compareSchema } from '../schemas/compare.schema.js';
import { compareContents } from '../services/compare.service.js';

/**
 * Controlador de POST /api/compare.
 * Soporta tanto archivos subidos en RAM (multipart/form-data) como texto pegado (application/json).
 */
export function handleCompare(req: Request, res: Response): void {
  // Extraemos los archivos cargados por Multer en memoria RAM (si los hay)
  const files = req.files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;

  // Si llegó un archivo en RAM, leemos su Buffer como texto UTF-8; si no, usamos el texto de req.body
  const contentA = files?.fileA?.[0]
    ? files.fileA[0].buffer.toString('utf-8')
    : req.body?.contentA;

  const contentB = files?.fileB?.[0]
    ? files.fileB[0].buffer.toString('utf-8')
    : req.body?.contentB;

  // Normalizamos 'sanitize' porque en multipart/form-data los booleanos llegan como texto ("true"/"false")
  let sanitize = req.body?.sanitize;
  if (typeof sanitize === 'string') {
    sanitize = sanitize.toLowerCase() !== 'false';
  }

  // Normalizamos 'customKeywords' por si llega como JSON string o separado por comas en form-data
  let customKeywords = req.body?.customKeywords;
  if (typeof customKeywords === 'string') {
    try {
      const parsed = JSON.parse(customKeywords);
      customKeywords = Array.isArray(parsed) ? parsed : [];
    } catch {
      // Si no era JSON, lo separamos por comas (ej. "CLAVE_SAT, PIN_CAJA")
      customKeywords = customKeywords
        .split(',')
        .map((k: string) => k.trim())
        .filter(Boolean);
    }
  }

  // Validamos toda la entrada con nuestro esquema de Zod antes de tocar los parsers
  const validation = compareSchema.safeParse({
    format: req.body?.format,
    contentA,
    contentB,
    sanitize,
    customKeywords,
  });

  if (!validation.success) {
    res.status(400).json({
      error: 'Datos de entrada inválidos.',
      details: validation.error.issues,
    });
    return;
  }

  // Ejecutamos el servicio de comparación (Parse -> Sanitize -> Diff)
  const result = compareContents(validation.data);

  if (!result.ok) {
    // Error de sintaxis en alguno de los archivos (422 Unprocessable Entity)
    res.status(422).json({
      error: `Error de sintaxis en el Archivo ${result.file}.`,
      file: result.file,
      line: result.error.line,
      message: result.error.message,
    });
    return;
  }

  // Respondemos con el resultado sanitizado y las diferencias calculadas
  res.status(200).json(result.data);
}