import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Globe,
  Loader2,
  MonitorCheck,
  RefreshCw,
  Server,
  WifiOff,
} from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { StatusBadge } from '../components/StatusBadge';
import imageService from '../services/imageService';
import { formatDateTime } from '../utils/formatters';

export function SystemStatusPage() {
  useDocumentTitle('System Status');

  const [isChecking, setIsChecking] = useState(true);
  const [health, setHealth] = useState(null);

  const runHealthCheck = useCallback(async () => {
    setIsChecking(true);

    try {
      const result = await imageService.checkSystemHealth();
      setHealth(result);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const checkHealth = async () => {
      try {
        const result = await imageService.checkSystemHealth();

        if (!cancelled) {
          setHealth(result);
        }
      } finally {
        if (!cancelled) {
          setIsChecking(false);
        }
      }
    };

    checkHealth();

    return () => {
      cancelled = true;
    };
  }, []);

  const backendState = isChecking
    ? 'loading'
    : health?.backend?.status === 'connected'
      ? 'connected'
      : 'disconnected';

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <span className="page-kicker">
            Connectivity & Diagnostics
          </span>

          <h1 className="page-title">System Status</h1>

          <p className="page-description">
            Verify frontend runtime health and check connectivity to the backend REST API
            configured via <code className="mono">VITE_API_BASE_URL</code>.
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={runHealthCheck}
            disabled={isChecking}
          >
            <RefreshCw
              size={17}
              className={isChecking ? 'icon-spin' : ''}
              aria-hidden="true"
            />

            <span>
              {isChecking ? 'Checking Status…' : 'Refresh Status'}
            </span>
          </button>
        </div>
      </div>

      {isChecking && (
        <div
          className="feedback-banner feedback-banner--info"
          role="status"
          aria-live="polite"
          style={{ marginBlockEnd: '20px' }}
        >
          <Loader2
            size={18}
            className="icon-spin"
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          />

          <div className="feedback-banner-body">
            <span className="feedback-banner-title">
              Probing service endpoints…
            </span>

            <span>
              Checking frontend runtime and backend API connectivity.
            </span>
          </div>
        </div>
      )}

      {!isChecking && health?.backend?.status === 'connected' && (
        <div
          className="feedback-banner feedback-banner--success"
          role="status"
          aria-live="polite"
          style={{ marginBlockEnd: '20px' }}
        >
          <CheckCircle2
            size={19}
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          />

          <div className="feedback-banner-body">
            <span className="feedback-banner-title">
              All services connected
            </span>

            <span>{health.backend.message}</span>
          </div>
        </div>
      )}

      {!isChecking && health?.backend?.status === 'disconnected' && (
        <div
          className="feedback-banner feedback-banner--info"
          role="status"
          aria-live="polite"
          style={{ marginBlockEnd: '20px' }}
        >
          <WifiOff
            size={19}
            style={{
              flexShrink: 0,
              color: 'var(--color-tangerine-text)',
            }}
            aria-hidden="true"
          />

          <div className="feedback-banner-body">
            <span className="feedback-banner-title">
              Backend API Disconnected — Running in Demo Mode
            </span>

            <span>{health.backend.message}</span>
          </div>
        </div>
      )}

      <section
        className="status-cards-grid"
        aria-label="Service status cards"
      >
        <article className="card service-card">
          <div className="service-card-head">
            <div className="service-card-title-row">
              <div className="service-icon-box" aria-hidden="true">
                <MonitorCheck size={21} />
              </div>

              <div>
                <h2 className="card-title">
                  Frontend Application
                </h2>

                <p className="card-subtitle">
                  React + Vite client interface
                </p>
              </div>
            </div>

            <StatusBadge
              status={isChecking ? 'loading' : 'connected'}
              label={isChecking ? 'Checking' : 'Operational'}
            />
          </div>

          <div className="service-kv-list">
            <div className="service-kv-row">
              <span className="service-kv-key">
                Runtime Mode
              </span>

              <span className="service-kv-val">
                {imageService.isDemoMode()
                  ? 'Demo Mode (Mock Data)'
                  : 'Live API Mode'}
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Client Version
              </span>

              <span className="service-kv-val mono">
                v1.0.0
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Validation Engine
              </span>

              <span className="service-kv-val">
                Active (JPG / JPEG / PNG · 10 MB)
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Last Checked
              </span>

              <span className="service-kv-val">
                {health?.checkedAt
                  ? formatDateTime(health.checkedAt)
                  : 'Checking…'}
              </span>
            </div>
          </div>
        </article>

        <article className="card service-card">
          <div className="service-card-head">
            <div className="service-card-title-row">
              <div className="service-icon-box" aria-hidden="true">
                <Server size={21} />
              </div>

              <div>
                <h2 className="card-title">
                  Backend API Connectivity
                </h2>

                <p className="card-subtitle">
                  Flask REST API health check
                </p>
              </div>
            </div>

            <StatusBadge
              status={backendState}
              label={
                isChecking
                  ? 'Checking'
                  : health?.backend?.status === 'connected'
                    ? 'Connected'
                    : 'Disconnected'
              }
            />
          </div>

          <div className="service-kv-list">
            <div className="service-kv-row">
              <span className="service-kv-key">
                Configured Base URL
              </span>

              <span className="service-kv-val mono">
                {imageService.getConfiguredBaseUrl() ||
                  'Not set (Demo Mode)'}
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Health Endpoint
              </span>

              <span className="service-kv-val mono">
                {health?.backend?.endpoint || 'GET /health'}
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Response Latency
              </span>

              <span className="service-kv-val tabular-nums">
                {health?.backend?.latencyMs !== null &&
                health?.backend?.latencyMs !== undefined
                  ? `${health.backend.latencyMs} ms`
                  : '—'}
              </span>
            </div>

            <div className="service-kv-row">
              <span className="service-kv-key">
                Status Summary
              </span>

              <span className="service-kv-val">
                {isChecking
                  ? 'Probing…'
                  : health?.backend?.status === 'connected'
                    ? 'Healthy'
                    : 'Offline / Mock Fallback'}
              </span>
            </div>
          </div>
        </article>
      </section>

      <section
        className="card card-padded"
        aria-label="Backend integration contract"
      >
        <div className="card-header">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <Globe
              size={19}
              style={{ color: 'var(--color-plum-900)' }}
              aria-hidden="true"
            />

            <div>
              <h2 className="card-title">
                Flask REST API Integration Endpoints
              </h2>

              <p className="card-subtitle">
                Centralized in{' '}
                <code className="mono">
                  src/services/imageService.js
                </code>{' '}
                for drop-in backend connectivity
              </p>
            </div>
          </div>

          <span className="spec-chip">
            <Activity size={13} aria-hidden="true" />
            <span>Axios Client</span>
          </span>
        </div>

        <div
          className="details-specs-grid"
          style={{ padding: 0 }}
        >
          <div className="spec-box">
            <span className="spec-box-label">
              Health Check
            </span>

            <span
              className="spec-box-value mono"
              style={{ fontSize: '0.86rem' }}
            >
              GET /health
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              List Images
            </span>

            <span
              className="spec-box-value mono"
              style={{ fontSize: '0.86rem' }}
            >
              GET /images
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Upload Image
            </span>

            <span
              className="spec-box-value mono"
              style={{ fontSize: '0.86rem' }}
            >
              POST /images/upload
            </span>
          </div>

          <div className="spec-box">
            <span className="spec-box-label">
              Image Details
            </span>

            <span
              className="spec-box-value mono"
              style={{ fontSize: '0.86rem' }}
            >
              GET /images/:id
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}