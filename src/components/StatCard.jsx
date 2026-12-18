export function StatCard({ label, value, meta, icon: Icon, tone = 'lime', featured = false }) {
  return (
    <article className={`stat-card ${featured ? 'stat-card--featured' : ''}`}>
      <div className="stat-card-top">
        <span className="stat-card-label">{label}</span>
        <span className={`stat-card-icon stat-card-icon--${tone}`} aria-hidden="true">
          <Icon size={19} strokeWidth={2.2} />
        </span>
      </div>
      <div className="stat-card-value tabular-nums">{value}</div>
      {meta && <div className="stat-card-meta">{meta}</div>}
    </article>
  );
}
