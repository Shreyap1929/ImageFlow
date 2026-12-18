import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, HardDrive } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { calculateSavingsPercent, formatBytes, formatRelativeTime } from '../utils/formatters';

export function ImageCard({ image }) {
  const previewSrc = image.processedUrl || image.originalUrl;
  const savings =
    image.status === 'completed'
      ? calculateSavingsPercent(image.originalSize, image.processedSize)
      : 0;

  return (
    <article className="gallery-card">
      <div className="gallery-thumb-wrap">
        <img
          src={previewSrc}
          alt={image.filename}
          className="gallery-thumb"
          loading="lazy"
        />
        <div className="gallery-thumb-status">
          <StatusBadge status={image.status} />
        </div>
        {savings > 0 && (
          <span className="gallery-savings-tag">−{savings}% size</span>
        )}
      </div>

      <div className="gallery-card-body">
        <h3 className="gallery-filename" title={image.filename}>
          {image.filename}
        </h3>

        <div className="gallery-meta-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Calendar size={13} aria-hidden="true" />
            {formatRelativeTime(image.uploadedAt)}
          </span>
          <span
            className="tabular-nums"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <HardDrive size={13} aria-hidden="true" />
            {image.processedSize
              ? formatBytes(image.processedSize)
              : formatBytes(image.originalSize)}
          </span>
        </div>

        <div className="gallery-card-footer">
          <span className="spec-chip">{image.format}</span>
          <Link to={`/images/${image.id}`} className="btn btn-secondary btn-sm">
            <span>View Details</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
