import type { ApiErrorInfo } from '../types';

interface SyntaxAlertProps {
  error: ApiErrorInfo;
}

export default function SyntaxAlert({ error }: SyntaxAlertProps) {
  return (
    <section
      role="alert"
      style={{
        padding: '14px 16px',
        backgroundColor: 'var(--diff-removed-bg)',
        border: '1px solid var(--diff-removed)',
        borderRadius: 'var(--radius-sm)',
        fontFamily: 'var(--font-mono)',
        fontSize: '13px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
        <strong style={{ color: 'var(--diff-removed)' }}>
          ERROR {error.status > 0 ? `HTTP ${error.status}` : 'DE CONEXIÓN'} // {error.title}
        </strong>
        {error.file && (
          <span
            style={{
              padding: '2px 8px',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--diff-removed)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '11px',
            }}
          >
            ARCHIVO {error.file}
            {error.line ? ` · LÍNEA ${error.line}` : ''}
          </span>
        )}
      </div>

      {error.detail && (
        <p style={{ color: 'var(--ink-primary)', fontSize: '12px' }}>{error.detail}</p>
      )}
    </section>
  );
}