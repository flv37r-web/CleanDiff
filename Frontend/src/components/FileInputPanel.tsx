import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import type { ComparePayload, SupportedFormat } from '../types';

interface FileInputPanelProps {
  isLoading: boolean;
  onCompare: (payload: ComparePayload) => void;
}

const FORMAT_OPTIONS: { value: SupportedFormat; label: string }[] = [
  { value: 'env', label: '.env' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'log', label: '.log' },
];

const SAMPLE_DATA: Record<SupportedFormat, { a: string; b: string; keywords: string }> = {
  env: {
    a: `APP_ENV=staging
PORT=3000
DB_HOST=10.0.0.12
API_KEY=sk_live_99482716253411aa
JWT_SECRET=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo
CLAVE_SAT=RFC990101XYZ`,
    b: `APP_ENV=production
PORT=3002
DB_HOST=10.0.0.45
API_KEY=sk_live_88371625341199bb
ENABLE_CACHE=true
CLAVE_SAT=RFC990101XYZ`,
    keywords: 'CLAVE_SAT',
  },
  json: {
    a: JSON.stringify(
      {
        service: 'payments-api',
        version: '1.2.0',
        timeoutMs: 3000,
        database: { host: 'db-staging.internal', password: 'super_secret_password_123' },
      },
      null,
      2
    ),
    b: JSON.stringify(
      {
        service: 'payments-api',
        version: '1.3.0',
        timeoutMs: 5000,
        retries: 3,
        database: { host: 'db-prod.internal', password: 'prod_secret_password_987' },
      },
      null,
      2
    ),
    keywords: '',
  },
  yaml: {
    a: `service: auth-worker
replicas: 2
env:
  LOG_LEVEL: debug
  TOKEN_SECRET: tok_staging_98123719823`,
    b: `service: auth-worker
replicas: 4
env:
  LOG_LEVEL: info
  TOKEN_SECRET: tok_prod_77412398123
  CORS_ORIGIN: https://app.example.com`,
    keywords: '',
  },
  log: {
    a: `2026-12-17 10:00:01 INFO Server started on port 3000
2026-12-17 10:00:04 WARN Deprecated header X-Client-Id
2026-12-17 10:00:09 INFO Auth token=Bearer_abc123secret999`,
    b: `2026-12-17 10:00:01 INFO Server started on port 3002
2026-12-17 10:00:09 INFO Auth token=Bearer_xyz987secret111
2026-12-17 10:00:12 INFO Healthcheck OK (12ms)`,
    keywords: '',
  },
};

function formatBytes(text: string): string {
  const bytes = new Blob([text]).size;
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

interface CodeEditorCardProps {
  label: string;
  format: SupportedFormat;
  value: string;
  file: File | null;
  onChange: (text: string) => void;
  onFileDrop: (file: File) => void;
  onShortcutSubmit: () => void;
}

function CodeEditorCard({
  label,
  format,
  value,
  file,
  onChange,
  onFileDrop,
  onShortcutSubmit,
}: CodeEditorCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = Math.max(1, value.split('\n').length);
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onShortcutSubmit();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) onFileDrop(selected);
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) onFileDrop(dropped);
  };

  return (
    <div
      className={`editor-card ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="editor-topbar">
        <div className="editor-title-group">
          <span className="editor-label">{label}</span>
          {file && (
            <span className="editor-filename" title={file.name}>
              {file.name}
            </span>
          )}
        </div>

        <div className="editor-title-group">
          <span className="editor-meta">
            {lineCount}L · {formatBytes(value)}
          </span>
          <label className="upload-trigger">
            Subir
            <input
              type="file"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      <div className="editor-body">
        <div ref={gutterRef} className="editor-gutter" aria-hidden="true">
          <pre style={{ fontFamily: 'inherit', margin: 0 }}>{lineNumbers}</pre>
        </div>
        <textarea
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder={`Pega o arrastra tu archivo ${format.toUpperCase()} (máx. 2 MB)...`}
        />
      </div>
    </div>
  );
}

export default function FileInputPanel({
  isLoading,
  onCompare,
}: FileInputPanelProps) {
  const [format, setFormat] = useState<SupportedFormat>('env');
  const [contentA, setContentA] = useState('');
  const [contentB, setContentB] = useState('');
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [keywordsText, setKeywordsText] = useState('');
  const [sanitize, setSanitize] = useState(true);
  const [swapRotated, setSwapRotated] = useState(false);

  const loadFileIntoSide = (selected: File, side: 'A' | 'B') => {
    if (side === 'A') setFileA(selected);
    else setFileB(selected);

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (side === 'A') setContentA(text);
      else setContentB(text);
    };
    reader.readAsText(selected);
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_DATA[format];
    setContentA(sample.a);
    setContentB(sample.b);
    setFileA(null);
    setFileB(null);
    setKeywordsText(sample.keywords);
  };

  const handleSwap = () => {
    setSwapRotated((prev) => !prev);
    setContentA(contentB);
    setContentB(contentA);
    setFileA(fileB);
    setFileB(fileA);
  };

  const handleClear = () => {
    setContentA('');
    setContentB('');
    setFileA(null);
    setFileB(null);
    setKeywordsText('');
  };

  const canSubmit = Boolean(contentA || contentB || fileA || fileB) && !isLoading;

  const triggerCompare = () => {
    if (!canSubmit) return;

    const customKeywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length >= 2)
      .slice(0, 20);

    onCompare({
      format,
      contentA,
      contentB,
      fileA,
      fileB,
      sanitize,
      customKeywords,
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerCompare();
  };

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="panel-body">
        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="segmented-control" role="tablist" aria-label="Formato de archivo">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={format === opt.value}
                  className={`segmented-btn ${format === opt.value ? 'is-active' : ''}`}
                  onClick={() => setFormat(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleLoadSample}
              title={`Cargar datos de prueba en formato ${format.toUpperCase()}`}
            >
              Cargar ejemplo
            </button>
          </div>

          <label className="sanitize-toggle">
            <input
              type="checkbox"
              checked={sanitize}
              onChange={(e) => setSanitize(e.target.checked)}
            />
            <span>
              <strong>Ocultar secretos</strong> automáticamente
            </span>
          </label>
        </div>

        <div className="editors-grid">
          <CodeEditorCard
            label="Origen (A)"
            format={format}
            value={contentA}
            file={fileA}
            onChange={(text) => {
              setContentA(text);
              setFileA(null);
            }}
            onFileDrop={(f) => loadFileIntoSide(f, 'A')}
            onShortcutSubmit={triggerCompare}
          />

          <div className="swap-column">
            <button
              type="button"
              className={`btn-swap ${swapRotated ? 'is-rotated' : ''}`}
              onClick={handleSwap}
              title="Intercambiar Origen A y Destino B"
              aria-label="Intercambiar archivos A y B"
            >
              ⇄
            </button>
          </div>

          <CodeEditorCard
            label="Destino (B)"
            format={format}
            value={contentB}
            file={fileB}
            onChange={(text) => {
              setContentB(text);
              setFileB(null);
            }}
            onFileDrop={(f) => loadFileIntoSide(f, 'B')}
            onShortcutSubmit={triggerCompare}
          />
        </div>

        <div className="form-footer">
          <div className="field-group">
            <label htmlFor="custom-keywords" className="field-label">
              Palabras clave adicionales a ocultar (opcional, separadas por coma)
            </label>
            <input
              id="custom-keywords"
              className="text-input"
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="Ej: CLAVE_SAT, PIN_INTERNO, FOLIO_PRIVADO"
            />
          </div>

          <div className="actions-row">
            <button
              type="button"
              className="btn"
              onClick={handleClear}
              disabled={isLoading || (!contentA && !contentB && !keywordsText)}
            >
              Limpiar
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!canSubmit}
              style={{ minWidth: '190px' }}
            >
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <span>Comparar</span>
                  <kbd className="kbd-hint">Ctrl ↵</kbd>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}