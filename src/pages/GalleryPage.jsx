import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff, RefreshCw, Search, UploadCloud, X } from 'lucide-react';
import { useImageFlow } from '../hooks/useImageFlow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ImageCard } from '../components/ImageCard';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'processing', label: 'Processing' },
  { value: 'failed', label: 'Failed' },
];

export function GalleryPage() {
  useDocumentTitle('Image Gallery');
  const { images, loading, stats } = useImageFlow();

  const searchId = useId();
  const sortId = useId();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const countsByStatus = useMemo(
    () => ({
      all: stats.total,
      completed: stats.completed,
      processing: stats.processing,
      failed: stats.failed,
    }),
    [stats]
  );

  const filteredImages = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matched = images.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        item.filename.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.uploadedAt) - new Date(b.uploadedAt);
        case 'name':
          return a.filename.localeCompare(b.filename);
        case 'size':
          return (b.originalSize || 0) - (a.originalSize || 0);
        case 'newest':
        default:
          return new Date(b.uploadedAt) - new Date(a.uploadedAt);
      }
    });
  }, [images, query, statusFilter, sortBy]);

  const hasActiveFilters = query.trim().length > 0 || statusFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('all');
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <span className="page-kicker">Asset Library</span>
          <h1 className="page-title">Image Gallery</h1>
          <p className="page-description">
            Showing <strong className="tabular-nums">{filteredImages.length}</strong> of{' '}
            <strong className="tabular-nums">{images.length}</strong> uploaded images. Click any
            card to compare original and optimized previews.
          </p>
        </div>

        <div className="page-actions">
          <Link to="/upload" className="btn btn-primary">
            <UploadCloud size={17} aria-hidden="true" />
            <span>Upload Image</span>
          </Link>
        </div>
      </div>

      <section className="card gallery-toolbar" aria-label="Search and filter controls">
        <div className="search-field">
          <label htmlFor={searchId} className="visually-hidden">
            Search images by filename
          </label>
          <Search size={17} className="search-icon" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            className="search-input"
            placeholder="Search by filename…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Clear filename search"
              onClick={() => setQuery('')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="filter-controls">
          <div className="filter-pills" role="group" aria-label="Filter by processing status">
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  className={`filter-pill ${active ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(filter.value)}
                >
                  <span>{filter.label}</span>
                  <span className="filter-pill-count">{countsByStatus[filter.value]}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor={sortId} className="visually-hidden">
              Sort images
            </label>
            <select
              id={sortId}
              className="sort-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Filename A–Z</option>
              <option value="size">Largest size</option>
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="card empty-state">
          <RefreshCw size={28} className="icon-spin" aria-hidden="true" />
          <p className="empty-state-copy">Loading image gallery…</p>
        </div>
      ) : filteredImages.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <ImageOff size={26} aria-hidden="true" />
          </div>
          <h2 className="empty-state-title">
            {hasActiveFilters ? 'No matching images found' : 'Your gallery is empty'}
          </h2>
          <p className="empty-state-copy">
            {hasActiveFilters
              ? 'No uploaded images matched your current filename query or processing status filter.'
              : 'Upload a JPG, JPEG, or PNG image to start building your processed media gallery.'}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Reset Search & Filters
            </button>
          ) : (
            <Link to="/upload" className="btn btn-primary">
              Upload Image
            </Link>
          )}
        </div>
      ) : (
        <section className="gallery-grid" aria-label="Uploaded images">
          {filteredImages.map((image) => (
            <ImageCard key={image.id} image={image} />
          ))}
        </section>
      )}
    </div>
  );
}
