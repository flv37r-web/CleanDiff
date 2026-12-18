import type { CompareResponse, HistoryEntry } from '../types';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onSelect: (result: CompareResponse) => void;
  onClear: () => void;
}

export default function HistoryPanel({
  entries,
  onSelect,
  onClear,
}: HistoryPanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="section-title">Historial local</span>
          <span className="mono-badge">{entries.length}/10</span>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-ghost"
            onClick={onClear}
          >
            Limpiar historial
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div style={{ padding: '20px 16px', fontSize: '13px', color: 'var(--ink-muted)' }}>
          Aún no hay comparaciones sanitizadas guardadas en este navegador.
        </div>
      ) : (
        <div>
          {entries.map((entry) => {
            const dateText = new Date(entry.timestamp).toLocaleString('es-MX', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
            const { added, removed, modified } = entry.result.stats;
            const redacted = entry.result.sanitizeSummary.totalRedacted;

            return (
              <div key={entry.id} className="history-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <span className="mono-badge">{entry.format.toUpperCase()}</span>
                  <span style={{ color: 'var(--ink-secondary)' }}>{dateText}</span>
                  <div className="diff-stats">
                    <span className="stat-added">+{added}</span>
                    <span className="stat-removed">-{removed}</span>
                    <span className="stat-modified">~{modified}</span>
                  </div>
                  {redacted > 0 && (
                    <span className="mono-badge is-secret">
                      {redacted} secreto(s)
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onSelect(entry.result)}
                >
                  Ver diff
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}