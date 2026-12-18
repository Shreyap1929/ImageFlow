import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  Images,
  LayoutDashboard,
  Menu,
  Plus,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useImageFlow } from '../hooks/useImageFlow';

const ROUTE_META = [
  {
    match: (path) => path === '/',
    title: 'Dashboard',
    subtitle: 'Overview of image throughput, status, and recent jobs',
  },
  {
    match: (path) => path.startsWith('/upload'),
    title: 'Upload Images',
    subtitle: 'Validate and submit JPG, JPEG, or PNG images into the pipeline',
  },
  {
    match: (path) => path.startsWith('/gallery'),
    title: 'Image Gallery',
    subtitle: 'Search, filter, and inspect every uploaded image asset',
  },
  {
    match: (path) => path.startsWith('/images/'),
    title: 'Image Details',
    subtitle: 'Compare original vs. optimized output and download results',
  },
  {
    match: (path) => path.startsWith('/status'),
    title: 'System Status',
    subtitle: 'Monitor frontend health and backend API connectivity',
  },
];

function SidebarContent({ stats, isDemoMode, onNavigate }) {
  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/upload', label: 'Upload Images', icon: UploadCloud },
    {
      to: '/gallery',
      label: 'Image Gallery',
      icon: Images,
      badge: stats.processing > 0 ? `${stats.processing} active` : null,
    },
    { to: '/status', label: 'System Status', icon: Activity },
  ];

  return (
    <>
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">
          <BrandMark size={24} />
        </div>
        <div>
          <div className="sidebar-brand-name">ImageFlow</div>
          <div className="sidebar-brand-tag">Image Processing SaaS</div>
        </div>
      </div>

      <nav aria-label="Primary">
        <div className="sidebar-nav-label">Workspace</div>
        <ul className="sidebar-nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'is-active' : ''}`
                  }
                >
                  <Icon size={18} strokeWidth={2.1} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="sidebar-link-badge">{item.badge}</span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-demo-card">
          <div className="sidebar-demo-head">
            <span className="sidebar-demo-pill">
              <Sparkles size={12} aria-hidden="true" />
              {isDemoMode ? 'Demo Mode' : 'API Connected'}
            </span>
          </div>
          <p className="sidebar-demo-copy">
            {isDemoMode
              ? 'Running on realistic local mock data and client-side preview optimization. Connect Flask via VITE_API_BASE_URL.'
              : 'Configured with VITE_API_BASE_URL for live Flask REST API integration.'}
          </p>
          <Link
            to="/status"
            onClick={onNavigate}
            className="btn btn-primary btn-sm"
            style={{ inlineSize: '100%' }}
          >
            Check System Status
          </Link>
        </div>
      </div>
    </>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const { stats, isDemoMode } = useImageFlow();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef(null);
  const drawerId = useId();

  const currentMeta =
    ROUTE_META.find((entry) => entry.match(pathname)) || ROUTE_META[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const handleDialogClick = (e) => {
    if (e.target === dialogRef.current) {
      setDrawerOpen(false);
    }
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <aside className="sidebar" aria-label="Sidebar">
        <SidebarContent stats={stats} isDemoMode={isDemoMode} />
      </aside>

      <dialog
        ref={dialogRef}
        id={drawerId}
        className="mobile-drawer"
        aria-label="Mobile navigation"
        onCancel={() => setDrawerOpen(false)}
        onClick={handleDialogClick}
      >
        <div className="mobile-drawer-sheet">
          <div className="mobile-drawer-header">
            <span style={{ fontSize: '0.82rem', fontWeight: 700, opacity: 0.72 }}>
              Navigation
            </span>
            <button
              type="button"
              className="mobile-drawer-close"
              aria-label="Close navigation menu"
              onClick={() => setDrawerOpen(false)}
              autoFocus
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <SidebarContent
            stats={stats}
            isDemoMode={isDemoMode}
            onNavigate={() => setDrawerOpen(false)}
          />
        </div>
      </dialog>

      <div className="app-main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-menu-btn"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <div className="topbar-breadcrumb">
              <span className="topbar-title">{currentMeta.title}</span>
              <span className="topbar-subtitle">{currentMeta.subtitle}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <Link
              to="/status"
              className="demo-mode-badge"
              title="View Demo Mode and API connectivity status"
            >
              <span className="demo-dot" aria-hidden="true" />
              <span>{isDemoMode ? 'Demo Mode' : 'API Mode'}</span>
            </Link>

            {pathname !== '/upload' && (
              <Link to="/upload" className="btn btn-primary btn-sm">
                <Plus size={16} aria-hidden="true" />
                <span className="topbar-upload-label">Upload Image</span>
              </Link>
            )}
          </div>
        </header>

        <main id="main-content" className="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
