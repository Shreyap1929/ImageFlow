
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import imageService from '../services/imageService';

const ImageFlowContext = createContext(null);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function ImageFlowProvider({ children }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isDemoMode = imageService.isDemoMode();

  // Manual gallery refresh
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

  // Initial image loading
  useEffect(() => {
    let cancelled = false;

    const loadInitialImages = async () => {
      try {
        const data = await imageService.listImages();

        if (!cancelled) {
          setImages(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Failed to load images.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitialImages();

    return () => {
      cancelled = true;
    };
  }, []);

  // Existing Flask / demo upload
  const uploadImage = useCallback(async (file, onProgress) => {
    const created = await imageService.uploadImage(file, onProgress);

    setImages((prev) => [
      created,
      ...prev.filter((item) => item.id !== created.id),
    ]);

    return created;
  }, []);

  // AWS serverless upload
  const uploadImageServerless = useCallback(async (file, onProgress) => {
    const created = await imageService.uploadImageServerless(
      file,
      onProgress
    );

    setImages((prev) => [
      created,
      ...prev.filter((item) => item.id !== created.id),
    ]);

    // S3 invokes the processor asynchronously.
    // Check for the completed image in the background.
    const uploadedFilename = created.s3Key
      ?.split('/')
      .pop()
      ?.replace(/\.[^.]+$/, '');

    (async () => {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await delay(2000);

        try {
          const processedImages = await imageService.listImages();

          const matchingImage = processedImages.find((item) =>
            item.id?.includes(uploadedFilename)
          );

          if (matchingImage) {
            setImages((prev) => [
              matchingImage,
              ...prev.filter(
                (item) =>
                  item.id !== created.id &&
                  item.id !== matchingImage.id
              ),
            ]);
            return;
          }
        } catch (err) {
          console.error('Gallery refresh failed:', err);
        }
      }
    })();

    return created;
  }, []);

  // Retry image processing
  const retryProcessing = useCallback(async (id) => {
    const updated = await imageService.retryProcessing(id);

    if (updated) {
      setImages((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
    }

    return updated;
  }, []);

  // Complete demo image processing
  const completeDemoProcessing = useCallback(async (id) => {
    const updated = await imageService.completeDemoProcessing(id);

    if (updated) {
      setImages((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
    }

    return updated;
  }, []);

  // Dashboard statistics
  const stats = useMemo(() => {
    const total = images.length;

    const processing = images.filter(
      (item) => item.status === 'processing'
    ).length;

    const completed = images.filter(
      (item) => item.status === 'completed'
    ).length;

    const failed = images.filter(
      (item) => item.status === 'failed'
    ).length;

    const completedItems = images.filter(
      (item) =>
        item.status === 'completed' &&
        item.originalSize &&
        item.processedSize
    );

    const totalOriginalBytes = completedItems.reduce(
      (sum, item) => sum + item.originalSize,
      0
    );

    const totalProcessedBytes = completedItems.reduce(
      (sum, item) => sum + item.processedSize,
      0
    );

    const savedBytes = Math.max(
      0,
      totalOriginalBytes - totalProcessedBytes
    );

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

  // Shared ImageFlow context
  const value = useMemo(
    () => ({
      images,
      loading,
      error,
      stats,
      isDemoMode,
      refreshImages,
      uploadImage,
      uploadImageServerless,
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
      uploadImageServerless,
      retryProcessing,
      completeDemoProcessing,
    ]
  );

  return (
    <ImageFlowContext.Provider value={value}>
      {children}
    </ImageFlowContext.Provider>
  );
}

// Custom hook
export function useImageFlow() {
  const ctx = useContext(ImageFlowContext);

  if (!ctx) {
    throw new Error(
      'useImageFlow must be used inside an ImageFlowProvider.'
    );
  }

  return ctx;
}