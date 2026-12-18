import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ImageFlowProvider } from './hooks/useImageFlow';
import { AppLayout } from './components/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { UploadPage } from './pages/UploadPage';
import { GalleryPage } from './pages/GalleryPage';
import { ImageDetailsPage } from './pages/ImageDetailsPage';
import { SystemStatusPage } from './pages/SystemStatusPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <ImageFlowProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/images/:id" element={<ImageDetailsPage />} />
            <Route path="/status" element={<SystemStatusPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ImageFlowProvider>
  );
}

export default App;
