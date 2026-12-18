import type {
  ApiErrorInfo,
  ComparePayload,
  CompareResponse,
  ExportFormat,
} from '../types';

// URL base de tu servidor Express (puerto 3002 donde corre tu Backend)
const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

/**
 * Construye el cuerpo de la petición:
 * - Si el usuario subió archivos reales (fileA o fileB), usa FormData (multipart/form-data)
 *   para que Multer los reciba directamente en RAM.
 * - Si solo pegó texto, envía JSON estándar.
 */
function buildRequestInit(
  payload: ComparePayload,
  extraFields?: Record<string, string>
): RequestInit {
  const hasFiles = Boolean(payload.fileA || payload.fileB);

  if (hasFiles) {
    const formData = new FormData();
    formData.append('format', payload.format);
    formData.append('sanitize', String(payload.sanitize));
    formData.append('customKeywords', JSON.stringify(payload.customKeywords));

    if (payload.fileA) {
      formData.append('fileA', payload.fileA);
    } else {
      formData.append('contentA', payload.contentA);
    }

    if (payload.fileB) {
      formData.append('fileB', payload.fileB);
    } else {
      formData.append('contentB', payload.contentB);
    }

    if (extraFields) {
      for (const [k, v] of Object.entries(extraFields)) {
        formData.append(k, v);
      }
    }

    return { method: 'POST', body: formData };
  }

  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      format: payload.format,
      contentA: payload.contentA,
      contentB: payload.contentB,
      sanitize: payload.sanitize,
      customKeywords: payload.customKeywords,
      ...extraFields,
    }),
  };
}

/**
 * Traduce errores HTTP (400, 413, 422, 500) a un objeto ApiErrorInfo claro.
 */
async function parseApiError(response: Response): Promise<ApiErrorInfo> {
  try {
    const body = await response.json();
    return {
      status: response.status,
      title: body.error || `Error HTTP ${response.status}`,
      file: body.file,
      line: body.line,
      detail: body.message,
    };
  } catch {
    return {
      status: response.status,
      title:
        response.status === 413
          ? 'Archivo demasiado grande (límite máximo: 2 MB).'
          : `Error inesperado del servidor (HTTP ${response.status}).`,
    };
  }
}

/**
 * Envía los dos archivos o textos a POST /api/compare y devuelve el diff sanitizado.
 */
export async function compareFiles(
  payload: ComparePayload
): Promise<CompareResponse> {
  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/api/compare`,
      buildRequestInit(payload)
    );
  } catch {
    const networkError: ApiErrorInfo = {
      status: 0,
      title: 'No se pudo conectar con el servidor CleanDiff.',
      detail: `Verifica que el backend esté encendido en ${API_BASE_URL}.`,
    };
    throw networkError;
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  return (await response.json()) as CompareResponse;
}

/**
 * Solicita un reporte limpio (.md o .txt) a POST /api/export y dispara la descarga
 * directa en el navegador sin guardar nada en disco del servidor.
 */
export async function downloadReport(
  payload: ComparePayload,
  exportFormat: ExportFormat
): Promise<void> {
  let response: Response;

  try {
    response = await fetch(
      `${API_BASE_URL}/api/export`,
      buildRequestInit(payload, { exportFormat })
    );
  } catch {
    const networkError: ApiErrorInfo = {
      status: 0,
      title: 'No se pudo conectar con el servidor para exportar.',
      detail: `Verifica que el backend esté encendido en ${API_BASE_URL}.`,
    };
    throw networkError;
  }

  if (!response.ok) {
    throw await parseApiError(response);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cleandiff-report.${exportFormat}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}