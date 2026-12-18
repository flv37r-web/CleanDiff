import type { SanitizeSummary } from '../types';

interface SecurityBannerProps {
  sanitized: boolean;
  summary: SanitizeSummary;
}

export default function SecurityBanner({
  sanitized,
  summary,
}: SecurityBannerProps) {
  const categories = Object.entries(summary.byCategory);
  const hasSecrets = sanitized && summary.totalRedacted > 0;

  const statusClass = !sanitized
    ? 'is-warning'
    : hasSecrets
      ? 'is-protected'
      : '';

  return (
    <section className={`audit-bar animate-enter ${statusClass}`}>
      <div style={{ color: 'var(--ink-primary)' }}>
        {!sanitized ? (
          <strong>Sanitización desactivada:</strong>
        ) : hasSecrets ? (
          <strong>{summary.totalRedacted} secreto(s) redactado(s)</strong>
        ) : (
          <strong>Auditoría completada:</strong>
        )}{' '}
        <span style={{ color: 'var(--ink-secondary)' }}>
          {!sanitized
            ? 'los valores originales son visibles en pantalla.'
            : hasSecrets
              ? 'protegidos antes de renderizar el diff.'
              : 'no se detectaron credenciales sensibles.'}
        </span>
      </div>

      {hasSecrets && categories.length > 0 && (
        <div className="badge-list">
          {categories.map(([cat, count]) => (
            <span key={cat} className="mono-badge is-secret">
              {cat}: {count}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}