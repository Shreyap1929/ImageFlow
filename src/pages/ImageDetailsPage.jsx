import { useEffect, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useImageFlow } from '../hooks/useImageFlow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { StatusBadge } from '../components/StatusBadge';
import imageService from '../services/imageService';
import {
  calculateSavingsPercent,
  formatBytes,
  formatDateTime,
  formatDimensions,
  triggerImageDownload,
} from '../utils/formatters';

export function ImageDetailsPage() {
  const { id } = useParams();

  const {
    images,
    isDemoMode,
    retryProcessing,
    completeDemoProcessing,
  } = useImageFlow();

  const contextItem = images.find((entry) => entry.id === id) || null;

  const [fetchState, setFetchState] = useState({
    id: null,
    item: null,
    status: 'loading',
  });

  const [viewMode, setViewMode] = useState('side-by-side');
  const [splitPercent, setSplitPercent] = useState(50);
  const [actionBusy, setActionBusy] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const sliderId = useId();

  useEffect(() => {
    if (contextItem) {
      return;
    }

    let cancelled = false;

    imageService
      .getImageById(id)
      .then((item) => {
        if (!cancelled) {
          setFetchState({
            id,
            item,
            status: 'loaded',
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchState({
            id,
            item: null,
            status: 'loaded',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, contextItem]);

  const fetchedItem =
    fetchState.id === id ? fetchState.item : null;

  const image = contextItem || fetchedItem;

  const loading =
    !contextItem &&
    (fetchState.id !== id || fetchState.status === 'loading');

  useDocumentTitle(image ? image.filename : 'Image Details');

  if (loading) {
    return (
      <div className="card empty-state">
        <Loader2 size={28} className="icon-spin" aria-hidden="true" />
        <p className="empty-state-copy">Loading image details…</p>
      </div>
    );
  }

  if (!image) {
    return (
      <div className="card empty-state">
        <div className="empty-state-icon">
          <AlertTriangle size={26} aria-hidden="true" />
        </div>

        <h1 className="empty-state-title">Image not found</h1>

        <p className="empty-state-copy">
          The requested image asset could not be located in the current
          session or API store.
        </p>

        <Link to="/gallery" className="btn btn-primary">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Gallery</span>
        </Link>
      </div>
    );
  }

  const savings =
    image.status === 'completed'
      ? calculateSavingsPercent(
          image.originalSize,
          image.processedSize
        )
      : 0;

  const canDownloadProcessed = Boolean(
    image.processedUrl && image.status === 'completed'
  );

  const handleDownload = async () => {
    if (!canDownloadProcessed) return;

    setDownloadError(null);

    try {
      await triggerImageDownload(
        image.processedUrl,
        `processed-${image.filename}`
      );
    } catch (err) {
      setDownloadError(
        err?.message || 'Unable to download processed image.'
      );
    }
  };

  const handleRetry = async () => {
    setActionBusy(true);

    try {
      await retryProcessing(image.id);
    } finally {
      setActionBusy(false);
    }
  };

  const handleCompleteDemo = async () => {
    setActionBusy(true);

    try {
      await completeDemoProcessing(image.id);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div>
      <div className="details-header-bar">
        <div className="details-title-group">
          <Link to="/gallery" className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Gallery</span>
          </Link>

          <StatusBadge status={image.status} />

          <span
            style={{
              fontSize: '0.84rem',
              color: 'var(--color-text-muted)',
            }}
          >
            Uploaded {formatDateTime(image.uploadedAt)}
          </span>
        </div>

        <div className="page-actions">
          {image.status === 'completed' && (
            <div
              className="details-mode-tabs"
              role="tablist"
              aria-label="Comparison view mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'side-by-side'}
                className={`details-mode-tab ${
                  viewMode === 'side-by-side' ? 'is-active' : ''
                }`}
                onClick={() => setViewMode('side-by-side')}
              >
                Side-by-Side
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'split'}
                className={`details-mode-tab ${
                  viewMode === 'split' ? 'is-active' : ''
                }`}
                onClick={() => setViewMode('split')}
              >
                Split Compare
              </button>
            </div>
          )}

          {image.status === 'failed' && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRetry}
              disabled={actionBusy}
            >
              <RefreshCw
                size={16}
                className={actionBusy ? 'icon-spin' : ''}
                aria-hidden="true"
              />
              <span>Retry Processing</span>
            </button>
          )}

          {image.status === 'processing' && isDemoMode && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCompleteDemo}
              disabled={actionBusy}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>Complete Demo Job</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownload}
            disabled={!canDownloadProcessed}
          >
            <Download size={17} aria-hidden="true" />
            <span>Download Processed Image</span>
          </button>
        </div>
      </div>

      <div style={{ marginBlockEnd: '20px' }}>
        <h1
          className="page-title"
          style={{ wordBreak: 'break-word' }}
        >
          {image.filename}
        </h1>
      </div>

      {downloadError && (
        <div
          className="feedback-banner feedback-banner--error"
          role="alert"
          style={{ marginBlockEnd: '18px' }}
        >
          <AlertTriangle size={18} aria-hidden="true" />

          <div className="feedback-banner-body">
            <span className="feedback-banner-title">
              Download error
            </span>
            <span>{downloadError}</span>
          </div>
        </div>
      )}

      {viewMode === 'split' &&
      image.status === 'completed' &&
      image.processedUrl ? (
        <section
          className="card split-compare-card"
          aria-label="Interactive split comparison"
        >
          <div className="split-viewport">
            <img
              src={image.processedUrl}
              alt={`Processed version of ${image.filename}`}
              className="split-img-base"
            />

            <img
              src={image.originalUrl}
              alt={`Original version of ${image.filename}`}
              className="split-img-overlay"
              style={{
                clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
              }}
            />

            <div
              className="split-divider-line"
              style={{
                insetInlineStart: `${splitPercent}%`,
              }}
            >
              <span
                className="split-divider-handle"
                aria-hidden="true"
              >
                ↔
              </span>
            </div>

            <span className="split-label split-label--left">
              Original · {formatBytes(image.originalSize)}
            </span>

            <span className="split-label split-label--right">
              Processed · {formatBytes(image.processedSize)}
            </span>
          </div>

          <div className="split-range-row">
            <SlidersHorizontal size={16} aria-hidden="true" />

            <label htmlFor={sliderId}>
              Comparison split ({splitPercent}% original)
            </label>

            <input
              id={sliderId}
              type="range"
              min="5"
              max="95"
              value={splitPercent}
              onChange={(event) =>
                setSplitPercent(Number(event.target.value))
              }
              className="split-range-input"
            />
          </div>
        </section>
      ) : (
        <section
          className="comparison-grid"
          aria-label="Original and processed comparison"
        >
          <article className="card preview-panel">
            <div className="preview-panel-head">
              <h2 className="preview-panel-title">
                Original Image
              </h2>

              <span className="preview-panel-size">
                {formatBytes(image.originalSize)}
              </span>
            </div>

            <div className="preview-stage">
              <img
                src={image.originalUrl}
                alt={`Original ${image.filename}`}
              />
            </div>

            <div className="preview-panel-foot">
              <span>Format: {image.format}</span>

              <span className="tabular-nums">
                {formatDimensions(
                  image.originalWidth,
                  image.originalHeight
                )}
              </span>
            </div>
          </article>

          <article className="card preview-panel">
            <div className="preview-panel-head">
              <h2 className="preview-panel-title">
                <span>Processed Image</span>

                {savings > 0 && (
                  <span className="status-badge status-badge--demo">
                    −{savings}%
                  </span>
                )}
              </h2>

              <span className="preview-panel-size">
                {image.processedSize
                  ? formatBytes(image.processedSize)
                  : 'Pending'}
              </span>
            </div>

            <div className="preview-stage">
              {image.status === 'completed' &&
              image.processedUrl ? (
                <img
                  src={image.processedUrl}
                  alt={`Processed ${image.filename}`}
                />
              ) : image.status === 'processing' ? (
                <div
                  className="empty-state"
                  style={{ padding: '24px' }}
                >
                  <Loader2
                    size={28}
                    className="icon-spin"
                    style={{
                      color: 'var(--color-tangerine-500)',
                    }}
                    aria-hidden="true"
                  />

                  <h3 className="empty-state-title">
                    Processing in queue
                  </h3>

                  <p className="empty-state-copy">
                    The optimization worker is compressing and
                    resizing this asset.
                  </p>
                </div>
              ) : (
                <div
                  className="empty-state"
                  style={{ padding: '24px' }}
                >
                  <AlertTriangle
                    size={28}
                    style={{
                      color: 'var(--color-danger-dot)',
                    }}
                    aria-hidden="true"
                  />

                  <h3 className="empty-state-title">
                    Processing failed
                  </h3>

                  <p className="empty-state-copy">
                    {image.errorMessage ||
                      'An error occurred during image optimization.'}
                  </p>
                </div>
              )}
            </div>

            <div className="preview-panel-foot">
              <span>Status: {image.status}</span>

              <span className="tabular-nums">
                {image.processedWidth && image.processedHeight
                  ? formatDimensions(
                      image.processedWidth,
                      image.processedHeight
                    )
                  : 'Dimensions pending'}
              </span>
            </div>
          </article>
        </section>
      )}

      <section
        className="card"
        aria-label="Image technical specifications"
      >
        <div
          className="card-header"
          style={{
            padding: '18px 20px 0 20px',
            marginBlockEnd: 0,
          }}
        >
          <div>
            <h2 className="card-title">
              Processing Specifications
            </h2>

            <p className="card-subtitle">
              Detailed size, dimension, and pipeline status telemetry
            </p>
          </div>

          {image.status === 'completed' && (
            <span className="status-badge status-badge--completed">
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>Optimized & Verified</span>
            </span>
          )}
        </div>

        <div className="details-specs-grid">
          <div className="spec-box">
            <span className="spec-box-label">
              Original File Size
            </span>
            <span className="spec-box-value">
              {formatBytes(image.originalSize)}
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Processed File Size
            </span>
            <span className="spec-box-value">
              {image.processedSize
                ? formatBytes(image.processedSize)
                : '—'}
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Size Reduction
            </span>
            <span className="spec-box-value">
              {savings > 0 ? `${savings}% smaller` : '—'}
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Original Dimensions
            </span>
            <span className="spec-box-value">
              {formatDimensions(
                image.originalWidth,
                image.originalHeight
              )}
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Processed Dimensions
            </span>
            <span className="spec-box-value">
              {formatDimensions(
                image.processedWidth,
                image.processedHeight
              )}
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Processing Time
            </span>
            <span className="spec-box-value">
              {image.processingTimeMs
                ? `${image.processingTimeMs} ms`
                : 'In progress'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}