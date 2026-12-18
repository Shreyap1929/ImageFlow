import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import imageService from '../services/imageService';

const ImageFlowContext = createContext(null);

export function ImageFlowProvider({ children }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isDemoMode = imageService.isDemoMode();

  const refreshImages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await imageService.listImages();
      setImages(data);
    } catch (err) {
      setError(err?.message || 'Failed to load images.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshImages();
  }, [refreshImages]);

  const uploadImage = useCallback(async (file, onProgress) => {
    const created = await imageService.uploadImage(file, onProgress);
    setImages((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    return created;
  }, []);

  const retryProcessing = useCallback(async (id) => {
    const updated = await imageService.retryProcessing(id);
    if (updated) {
      setImages((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
    return updated;
  }, []);

  const completeDemoProcessing = useCallback(async (id) => {
    const updated = await imageService.completeDemoProcessing(id);
    if (updated) {
      setImages((prev) => prev.map((item) => (item.id === id ? updated : item)));
    }
    return updated;
  }, []);

  const stats = useMemo(() => {
    const total = images.length;
    const processing = images.filter((i) => i.status === 'processing').length;
    const completed = images.filter((i) => i.status === 'completed').length;
    const failed = images.filter((i) => i.status === 'failed').length;

    const completedItems = images.filter(
      (i) => i.status === 'completed' && i.originalSize && i.processedSize
    );
    const totalOriginalBytes = completedItems.reduce((sum, i) => sum + i.originalSize, 0);
    const totalProcessedBytes = completedItems.reduce((sum, i) => sum + i.processedSize, 0);
    const savedBytes = Math.max(0, totalOriginalBytes - totalProcessedBytes);
    const avgSavingsPercent =
      totalOriginalBytes > 0
        ? Math.round((savedBytes / totalOriginalBytes) * 1000) / 10
        : 0;

    return {
      total,
      processing,
      completed,
      failed,
      savedBytes,
      avgSavingsPercent,
    };
  }, [images]);

  const value = useMemo(
    () => ({
      images,
      loading,
      error,
      stats,
      isDemoMode,
      refreshImages,
      uploadImage,
      retryProcessing,
      completeDemoProcessing,
    }),
    [
      images,
      loading,
      error,
      stats,
      isDemoMode,
      refreshImages,
      uploadImage,
      retryProcessing,
      completeDemoProcessing,
    ]
  );

  return <ImageFlowContext.Provider value={value}>{children}</ImageFlowContext.Provider>;
}

export function useImageFlow() {
  const ctx = useContext(ImageFlowContext);
  if (!ctx) {
    throw new Error('useImageFlow must be used inside an ImageFlowProvider.');
  }
  return ctx;
}
