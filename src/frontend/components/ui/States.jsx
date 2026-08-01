/**
 * Cross-cutting view states.
 *
 * Every view that loads data has to handle three situations — loading,
 * empty, and error — and do it the same way everywhere. Keeping them here
 * stops each view from inventing its own.
 */

export function Skeleton({ rows = 5 }) {
  return (
    <div className="stack stack--tight" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" style={{ height: 34, opacity: 1 - i * 0.12 }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = '📭', title, hint, action }) {
  return (
    <div className="empty">
      <div className="empty__icon" aria-hidden="true">{icon}</div>
      <p style={{ fontWeight: 600, color: 'var(--ink)' }}>{title}</p>
      {hint && <p className="small">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  return (
    <div className="banner" role="alert">
      <div className="row row--between row--wrap">
        <span>{error?.message ?? 'Something went wrong.'}</span>
        {onRetry && (
          <button type="button" className="btn btn--sm" onClick={onRetry}>Retry</button>
        )}
      </div>
    </div>
  );
}
