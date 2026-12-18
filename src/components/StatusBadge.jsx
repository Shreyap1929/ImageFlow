const STATUS_LABELS = {
  completed: 'Completed',
  processing: 'Processing',
  failed: 'Failed',
  connected: 'Connected',
  disconnected: 'Disconnected',
  loading: 'Checking',
  demo: 'Demo Mode',
};

export function StatusBadge({ status, label }) {
  const normalized = status || 'processing';
  const text = label || STATUS_LABELS[normalized] || normalized;

  return (
    <span className={`status-badge status-badge--${normalized}`}>
      <span className="status-badge-dot" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
