import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="card empty-state">
      <div className="empty-state-icon">
        <Compass size={26} aria-hidden="true" />
      </div>
      <h1 className="empty-state-title">Page not found</h1>
      <p className="empty-state-copy">
        The route you visited does not exist in ImageFlow. Return to the dashboard to manage
        your images.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
