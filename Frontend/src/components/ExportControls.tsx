import { useState } from 'react';
import { downloadReport } from '../services/api';
import type { ApiErrorInfo, ComparePayload, ExportFormat } from '../types';

interface ExportControlsProps {
  payload: ComparePayload | null;
  onError: (err: ApiErrorInfo) => void;
}

export default function ExportControls({
  payload,
  onError,
}: ExportControlsProps) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  if (!payload) return null;

  const handleDownload = async (format: ExportFormat) => {
    setExporting(format);
    try {
      await downloadReport(payload, format);
    } catch (err) {
      onError(err as ApiErrorInfo);
    } finally {
      setExporting(null);
    }
  };

  return (
    <section className="panel">
      <div className="panel-header" style={{ backgroundColor: 'var(--bg-panel)', borderBottom: 'none' }}>
        <div>
          <div className="section-title">Exportación segura</div>
          <div className="section-meta">
            Genera un reporte sanitizado listo para compartir en Jira, Slack o correo.
          </div>
        </div>

        <div className="actions-row">
          <button
            type="button"
            className="btn"
            disabled={exporting !== null}
            onClick={() => handleDownload('md')}
          >
            {exporting === 'md' ? 'Generando .md...' : 'Descargar .md'}
          </button>

          <button
            type="button"
            className="btn"
            disabled={exporting !== null}
            onClick={() => handleDownload('txt')}
          >
            {exporting === 'txt' ? 'Generando .txt...' : 'Descargar .txt'}
          </button>
        </div>
      </div>
    </section>
  );
}