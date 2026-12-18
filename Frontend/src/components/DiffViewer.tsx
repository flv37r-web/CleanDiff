import { useState } from 'react';
import type { CompareResponse, DiffItem } from '../types';

interface DiffViewerProps {
  result: CompareResponse;
}

type ViewMode = 'unified' | 'split';

function formatValue(val: unknown): string {
  if (val === undefined) return '';
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}

function isRedactedValue(val: unknown): boolean {
  return typeof val === 'string' && val.includes('[REDACTED_');
}

function ValueCell({ value }: { value: unknown }) {
  const text = formatValue(value);
  if (isRedactedValue(value)) {
    return <span className="mono-badge is-secret">{text}</span>;
  }
  return <span>{text}</span>;
}

function buildCopyText(diffs: DiffItem[]): string {
  return diffs
    .map((item) => {
      const prefix = item.key ? `${item.key}: ` : '';
      if (item.status === 'added') return `+ ${prefix}${formatValue(item.newValue)}`;
      if (item.status === 'removed') return `- ${prefix}${formatValue(item.oldValue)}`;
      if (item.status === 'modified') {
        return `~ ${prefix}${formatValue(item.oldValue)} -> ${formatValue(item.newValue)}`;
      }
      return `  ${prefix}${formatValue(item.newValue)}`;
    })
    .join('\n');
}

export default function DiffViewer({ result }: DiffViewerProps) {
  const [onlyChanges, setOnlyChanges] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('unified');
  const [copied, setCopied] = useState(false);

  const visibleDiffs: DiffItem[] = onlyChanges
    ? result.diffs.filter((d) => d.status !== 'unchanged')
    : result.diffs;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyText(visibleDiffs));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="panel animate-enter">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <span className="section-title">
            Diferencias ({result.format.toUpperCase()})
          </span>
          <div className="diff-stats">
            <span className="stat-added">+{result.stats.added}</span>
            <span className="stat-removed">-{result.stats.removed}</span>
            <span className="stat-modified">~{result.stats.modified}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div className="segmented-control" role="tablist" aria-label="Modo de vista del diff">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'unified'}
              className={`segmented-btn ${viewMode === 'unified' ? 'is-active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              onClick={() => setViewMode('unified')}
            >
              Unificado
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'split'}
              className={`segmented-btn ${viewMode === 'split' ? 'is-active' : ''}`}
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              onClick={() => setViewMode('split')}
            >
              Dividido
            </button>
          </div>

          <button
            type="button"
            className={`btn ${onlyChanges ? 'btn-primary' : ''}`}
            style={{ padding: '5px 11px', fontSize: '12px' }}
            onClick={() => setOnlyChanges((prev) => !prev)}
          >
            {onlyChanges ? 'Solo cambios' : 'Todos'}
          </button>

          <button
            type="button"
            className="btn"
            style={{ padding: '5px 11px', fontSize: '12px', minWidth: '86px' }}
            onClick={handleCopy}
            disabled={visibleDiffs.length === 0}
          >
            {copied ? '✓ Copiado' : 'Copiar'}
          </button>
        </div>
      </div>

      {visibleDiffs.length === 0 ? (
        <div style={{ padding: '24px', color: 'var(--ink-secondary)', textAlign: 'center', fontSize: '13px' }}>
          No hay diferencias para mostrar con el filtro actual.
        </div>
      ) : viewMode === 'unified' ? (
        <div className="diff-list">
          {visibleDiffs.map((item, idx) => {
            const rowClass =
              item.status === 'added'
                ? 'is-added'
                : item.status === 'removed'
                  ? 'is-removed'
                  : item.status === 'modified'
                    ? 'is-modified'
                    : '';

            const symbol =
              item.status === 'added'
                ? '+'
                : item.status === 'removed'
                  ? '-'
                  : item.status === 'modified'
                    ? '~'
                    : ' ';

            const symbolClass =
              item.status === 'added'
                ? 'stat-added'
                : item.status === 'removed'
                  ? 'stat-removed'
                  : item.status === 'modified'
                    ? 'stat-modified'
                    : '';

            return (
              <div key={`${item.key ?? 'line'}-${idx}`} className={`diff-row ${rowClass}`}>
                <span className={`diff-symbol ${symbolClass}`}>{symbol}</span>
                <div>
                  {item.key && <span className="diff-key">{item.key}:</span>}

                  {item.status === 'modified' ? (
                    <span>
                      <ValueCell value={item.oldValue} />
                      <span className="diff-arrow">→</span>
                      <ValueCell value={item.newValue} />
                    </span>
                  ) : item.status === 'removed' ? (
                    <ValueCell value={item.oldValue} />
                  ) : (
                    <ValueCell value={item.newValue} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="diff-list">
          <div className="diff-split-header">
            <div>Origen (A)</div>
            <div>Destino (B)</div>
          </div>
          {visibleDiffs.map((item, idx) => {
            const leftIsRemoved = item.status === 'removed' || item.status === 'modified';
            const rightIsAdded = item.status === 'added' || item.status === 'modified';

            return (
              <div key={`${item.key ?? 'split'}-${idx}`} className="diff-split-row">
                {/* Columna Izquierda (Origen A) */}
                <div
                  className={`diff-split-cell ${
                    item.status === 'added'
                      ? 'is-empty'
                      : leftIsRemoved
                        ? 'is-removed'
                        : ''
                  }`}
                >
                  <span className={`diff-symbol ${leftIsRemoved ? 'stat-removed' : ''}`}>
                    {item.status === 'added' ? '' : leftIsRemoved ? '-' : ' '}
                  </span>
                  <div>
                    {item.status !== 'added' && (
                      <>
                        {item.key && <span className="diff-key">{item.key}:</span>}
                        <ValueCell value={item.status === 'unchanged' ? item.newValue : item.oldValue} />
                      </>
                    )}
                  </div>
                </div>

                {/* Columna Derecha (Destino B) */}
                <div
                  className={`diff-split-cell ${
                    item.status === 'removed'
                      ? 'is-empty'
                      : rightIsAdded
                        ? 'is-added'
                        : ''
                  }`}
                >
                  <span className={`diff-symbol ${rightIsAdded ? 'stat-added' : ''}`}>
                    {item.status === 'removed' ? '' : rightIsAdded ? '+' : ' '}
                  </span>
                  <div>
                    {item.status !== 'removed' && (
                      <>
                        {item.key && <span className="diff-key">{item.key}:</span>}
                        <ValueCell value={item.newValue} />
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}