import { useState } from 'react';
import FileInputPanel from './components/FileInputPanel';
import SecurityBanner from './components/SecurityBanner';
import SyntaxAlert from './components/SyntaxAlert';
import DiffViewer from './components/DiffViewer';
import ExportControls from './components/ExportControls';
import HistoryPanel from './components/HistoryPanel';
import { compareFiles } from './services/api';
import {
  loadHistory,
  saveToHistory,
  clearHistory,
} from './services/history';
import type {
  ApiErrorInfo,
  ComparePayload,
  CompareResponse,
  HistoryEntry,
} from './types';

export default function App() {
  // Estados principales del flujo de comparación, errores e historial local
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [lastPayload, setLastPayload] = useState<ComparePayload | null>(null);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  // Envía los archivos/textos a POST /api/compare y guarda en historial solo si está sanitizado
  const handleCompare = async (payload: ComparePayload) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await compareFiles(payload);
      setResult(data);
      setLastPayload(payload);
      setHistory(saveToHistory(data));
    } catch (err) {
      setResult(null);
      setLastPayload(null);
      setError(err as ApiErrorInfo);
    } finally {
      setIsLoading(false);
    }
  };

  // Carga en el visor una comparación sanitizada guardada previamente en localStorage
  const handleSelectHistory = (savedResult: CompareResponse) => {
    setError(null);
    setResult(savedResult);
    setLastPayload(null); // No se re-exporta desde historial porque no guardamos el texto original
  };

  // Elimina todos los registros del historial local
  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        {/* Cabecera principal con identidad de marca e indicador de estado local */}
        <header className="app-header">
          <div className="brand-lockup">
            <div>
              <div className="brand-group">
                <h1 className="brand-title">
                  Clean<span style={{ color: 'var(--accent)' }}>Diff</span>
                </h1>
                <span className="brand-version-pill">v1.0</span>
              </div>
              <p className="brand-subtitle">
                Comparación y sanitización en memoria · Sin persistencia en disco
              </p>
            </div>
          </div>

          <div className="status-pill" title="Servidor local de procesamiento en RAM">
            <span className="status-dot" aria-hidden="true" />
            <span>localhost:3002</span>
          </div>
        </header>

        {/* Flujo vertical principal de la aplicación */}
        <main className="app-container" style={{ margin: 0, maxWidth: 'none' }}>
          <FileInputPanel isLoading={isLoading} onCompare={handleCompare} />

          {error && <SyntaxAlert error={error} />}

          {result && (
            <>
              <SecurityBanner
                sanitized={result.sanitized}
                summary={result.sanitizeSummary}
              />
              <DiffViewer result={result} />
              <ExportControls payload={lastPayload} onError={setError} />
            </>
          )}

          <HistoryPanel
            entries={history}
            onSelect={handleSelectHistory}
            onClear={handleClearHistory}
          />
        </main>
      </div>
    </div>
  );
}