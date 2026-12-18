import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ImageFlow` : 'ImageFlow — Image Processing Platform';
  }, [title]);
}
