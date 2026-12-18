import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { useImageFlow } from '../hooks/useImageFlow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { formatBytes, formatDimensions, formatRelativeTime } from '../utils/formatters';

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { images, loading, error, stats, isDemoMode, refreshImages } = useImageFlow();

  const recentImages = images.slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <span className="page-kicker">Pipeline Overview</span>
          <h1 className="page-title">Image Processing Dashboard</h1>
          <p className="page-description">
            Track uploaded assets, monitor active optimization jobs, and inspect processed
            output across your ImageFlow pipeline.
          </p>
        </div>

        <div className="page-actions">
          <Link to="/gallery" className="btn btn-secondary">
            <ImageIcon size={17} aria-hidden="true" />
            <span>Browse Gallery</span>
          </Link>
          <Link to="/upload" className="btn btn-primary">
            <UploadCloud size={17} aria-hidden="true" />
            <span>Quick Upload</span>
          </Link>
        </div>
      </div>

      <section aria-label="Pipeline metrics" className="stats-grid">
        <StatCard
          label="Total Images Uploaded"
          value={stats.total}
          meta="All assets registered in pipeline"
          icon={Layers}
          tone="plum"
          featured
        />
        <StatCard
          label="Currently Processing"
          value={stats.processing}
          meta="Active optimization queue"
          icon={Cpu}
          tone="tangerine"
        />
        <StatCard
          label="Successfully Completed"
          value={stats.completed}
          meta="Ready for preview & download"
          icon={CheckCircle2}
          tone="lime"
        />
        <StatCard
          label="Failed Images"
          value={stats.failed}
          meta="Requires retry or inspection"
          icon={AlertTriangle}
          tone="danger"
        />
      </section>

      <section aria-label="Efficiency summary and quick upload" className="dashboard-insights">
        <div className="card card-padded">
          <div className="card-header">
            <div>
              <h2 className="card-title">Optimization Impact</h2>
              <p className="card-subtitle">
                Bandwidth and storage saved across completed image assets
              </p>
            </div>
            <StatusBadge
              status={isDemoMode ? 'demo' : 'connected'}
              label={isDemoMode ? 'Demo Mode Active' : 'Live API'}
            />
          </div>

          <div className="savings-metrics">
            <div className="savings-tile">
              <span className="savings-tile-label">Total Storage Saved</span>
              <span className="savings-tile-value">{formatBytes(stats.savedBytes)}</span>
            </div>
            <div className="savings-tile">
              <span className="savings-tile-label">Average Compression</span>
              <span className="savings-tile-value">{stats.avgSavingsPercent}%</span>
            </div>
            <div className="savings-tile">
              <span className="savings-tile-label">Accepted Formats</span>
              <span className="savings-tile-value">JPG · PNG</span>
            </div>
          </div>
        </div>

        <div className="quick-action-panel">
          <div className="quick-action-accent" aria-hidden="true" />
          <div>
            <h2 className="quick-action-title">Process a new image</h2>
            <p className="quick-action-copy" style={{ marginBlockStart: '8px' }}>
              Drop JPG, JPEG, or PNG files up to 10 MB to preview compression savings and
              dimensions instantly.
            </p>
          </div>
          <Link to="/upload" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            <UploadCloud size={17} aria-hidden="true" />
            <span>Upload Image</span>
          </Link>
        </div>
      </section>

      <section aria-label="Recent uploads" className="card">
        <div className="card-header" style={{ padding: '20px 20px 0 20px' }}>
          <div>
            <h2 className="card-title">Recent Uploads</h2>
            <p className="card-subtitle">Latest images entering the processing pipeline</p>
          </div>
          <Link to="/gallery" className="btn btn-ghost btn-sm">
            <span>View All</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="empty-state">
            <RefreshCw size={26} className="icon-spin" aria-hidden="true" />
            <p className="empty-state-copy">Loading recent uploads…</p>
          </div>
        ) : error ? (
          <div style={{ padding: '20px' }}>
            <div className="feedback-banner feedback-banner--error" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <div className="feedback-banner-body">
                <span className="feedback-banner-title">Unable to load uploads</span>
                <span>{error}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={refreshImages}>
                Retry
              </button>
            </div>
          </div>
        ) : recentImages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <UploadCloud size={26} aria-hidden="true" />
            </div>
            <h3 className="empty-state-title">No images uploaded yet</h3>
            <p className="empty-state-copy">
              Upload your first image to see processing status and optimization metrics here.
            </p>
            <Link to="/upload" className="btn btn-primary">
              Upload First Image
            </Link>
          </div>
        ) : (
          <ul className="recent-list">
            {recentImages.map((item) => (
              <li key={item.id} className="recent-row">
                <img
                  src={item.processedUrl || item.originalUrl}
                  alt={item.filename}
                  className="recent-thumb"
                />

                <div className="recent-file-info">
                  <span className="recent-filename" title={item.filename}>
                    {item.filename}
                  </span>
                  <span className="recent-meta">
                    <span>{item.format}</span>
                    <span>•</span>
                    <span>{formatDimensions(item.originalWidth, item.originalHeight)}</span>
                    <span>•</span>
                    <span>{formatRelativeTime(item.uploadedAt)}</span>
                  </span>
                </div>

                <span className="recent-row-hide-sm tabular-nums" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                  {item.processedSize
                    ? `${formatBytes(item.originalSize)} → ${formatBytes(item.processedSize)}`
                    : formatBytes(item.originalSize)}
                </span>

                <div className="recent-row-hide-sm">
                  <StatusBadge status={item.status} />
                </div>

                <div className="recent-row-action">
                  <Link to={`/images/${item.id}`} className="btn btn-secondary btn-sm">
                    <span>Details</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
