
import apiClient, { API_BASE_URL, IS_DEMO_MODE } from './apiClient';
import { INITIAL_MOCK_IMAGES, MOCK_PROCESSING_FALLBACKS } from './mockData';
import {
  createDemoOptimizedImage,
  readImageDimensions,
} from '../utils/fileValidation';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let demoImagesStore = [...INITIAL_MOCK_IMAGES];

// --------------------------------------------------
// NORMALIZE FLASK API RESPONSE FOR REACT
// --------------------------------------------------

const normalizeImage = (item) => {
  if (!item) return null;

  const baseUrl = API_BASE_URL.replace(/\/+$/, '');

  const makeUrl = (path) => {
    if (!path) return null;

    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }

    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const filename = item.filename || '';

  return {
    ...item,

    id: item.id,
    filename,

    // Backend sends "processed"; frontend uses "completed".
    status: item.status === 'processed'
      ? 'completed'
      : item.status,

    format:
      item.original_format ||
      filename.split('.').pop()?.toUpperCase() ||
      'Unknown',

    originalSize: item.original_size ?? item.originalSize ?? null,
    processedSize: item.processed_size ?? item.processedSize ?? null,

    originalWidth:
      item.original_dimensions?.width ?? item.originalWidth ?? null,

    originalHeight:
      item.original_dimensions?.height ?? item.originalHeight ?? null,

    processedWidth:
      item.processed_dimensions?.width ?? item.processedWidth ?? null,

    processedHeight:
      item.processed_dimensions?.height ?? item.processedHeight ?? null,

    originalUrl: makeUrl(item.original_url || item.originalUrl),
    processedUrl: makeUrl(item.processed_url || item.processedUrl),

    // Backend processing_time is in seconds.
    // Frontend displays milliseconds.
    processingTimeMs:
      typeof item.processing_time === 'number'
        ? Math.round(item.processing_time * 1000)
        : item.processingTimeMs ?? null,

    uploadedAt: item.uploaded_at || item.uploadedAt || null,

    errorMessage: item.error || item.errorMessage || null,
  };
};

// --------------------------------------------------
// CENTRALIZED IMAGE API SERVICE
// --------------------------------------------------

export const imageService = {
  isDemoMode() {
    return IS_DEMO_MODE;
  },

  getConfiguredBaseUrl() {
    return API_BASE_URL;
  },

  // ------------------------------------------------
  // GET ALL IMAGES
  // ------------------------------------------------

  async listImages() {
    if (IS_DEMO_MODE) {
      await delay(140);
      return [...demoImagesStore];
    }

    const response = await apiClient.get('/images');

    const images = response.data?.images ?? [];

    return images.map(normalizeImage);
  },

  // ------------------------------------------------
  // GET IMAGE DETAILS
  // ------------------------------------------------

  async getImageById(id) {
    if (IS_DEMO_MODE) {
      await delay(100);

      return demoImagesStore.find((item) => item.id === id) || null;
    }

    const response = await apiClient.get(
      `/images/${encodeURIComponent(id)}`
    );

    return normalizeImage(response.data?.image ?? response.data);
  },

  // ------------------------------------------------
  // UPLOAD AND PROCESS IMAGE
  // ------------------------------------------------

  async uploadImage(file, onProgress) {
    if (IS_DEMO_MODE) {
      const start = performance.now();

      const [dimensions, optimized] = await Promise.all([
        readImageDimensions(file),
        createDemoOptimizedImage(file),
      ]);

      const steps = [18, 42, 68, 89, 100];

      for (const pct of steps) {
        if (typeof onProgress === 'function') {
          onProgress(pct);
        }

        await delay(180);
      }

      const originalUrl = URL.createObjectURL(file);
      const format = file.type === 'image/png' ? 'PNG' : 'JPEG';

      const newRecord = {
        id: `img-${Date.now().toString(36)}`,
        filename: file.name,
        format,
        status: 'completed',
        uploadedAt: new Date().toISOString(),
        originalUrl,
        processedUrl: optimized.processedUrl,
        originalSize: file.size,
        processedSize: optimized.processedSize,
        originalWidth: dimensions.width,
        originalHeight: dimensions.height,
        processedWidth: optimized.processedWidth,
        processedHeight: optimized.processedHeight,
        processingTimeMs: Math.round(performance.now() - start),
        errorMessage: null,
      };

      demoImagesStore = [newRecord, ...demoImagesStore];

      return newRecord;
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post('/images/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },

      onUploadProgress: (progressEvent) => {
        if (!onProgress || !progressEvent.total) return;

        const pct = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );

        onProgress(pct);
      },
    });

    return normalizeImage(response.data?.image ?? response.data);
  },

  // ------------------------------------------------
  // RETRY IMAGE PROCESSING
  // ------------------------------------------------

  async retryProcessing(id) {
    if (IS_DEMO_MODE) {
      await delay(650);

      const fallback = MOCK_PROCESSING_FALLBACKS[id];
      let updated = null;

      demoImagesStore = demoImagesStore.map((item) => {
        if (item.id !== id) return item;

        updated = {
          ...item,
          status: 'completed',
          processedUrl: fallback?.processedUrl || item.originalUrl,
          processedSize:
            fallback?.processedSize ||
            Math.round(item.originalSize * 0.42),
          processedWidth:
            fallback?.processedWidth || item.originalWidth,
          processedHeight:
            fallback?.processedHeight || item.originalHeight,
          processingTimeMs: fallback?.processingTimeMs || 1120,
          errorMessage: null,
        };

        return updated;
      });

      return updated;
    }

    const response = await apiClient.post(
      `/images/${encodeURIComponent(id)}/retry`
    );

    return normalizeImage(response.data?.image ?? response.data);
  },

  // ------------------------------------------------
  // COMPLETE DEMO PROCESSING
  // ------------------------------------------------

  async completeDemoProcessing(id) {
    if (!IS_DEMO_MODE) return null;

    const fallback = MOCK_PROCESSING_FALLBACKS[id];
    let updated = null;

    demoImagesStore = demoImagesStore.map((item) => {
      if (item.id !== id || item.status !== 'processing') {
        return item;
      }

      updated = {
        ...item,
        status: 'completed',
        processedUrl: fallback?.processedUrl || item.originalUrl,
        processedSize:
          fallback?.processedSize ||
          Math.round(item.originalSize * 0.4),
        processedWidth:
          fallback?.processedWidth || item.originalWidth,
        processedHeight:
          fallback?.processedHeight || item.originalHeight,
        processingTimeMs: fallback?.processingTimeMs || 1320,
        errorMessage: null,
      };

      return updated;
    });

    return updated;
  },

  // ------------------------------------------------
  // SYSTEM HEALTH CHECK
  // ------------------------------------------------

  async checkSystemHealth() {
    const checkedAt = new Date().toISOString();

    if (IS_DEMO_MODE) {
      await delay(420);

      return {
        frontend: {
          status: 'connected',
          label: 'Operational',
          mode: 'Demo Mode',
          version: '1.0.0',
        },

        backend: {
          status: 'disconnected',
          label: 'Disconnected (Demo Mode)',
          endpoint: 'VITE_API_BASE_URL not configured',
          latencyMs: null,
          message:
            'Running with local mock pipeline data. Set VITE_API_BASE_URL in .env to connect a Flask REST backend.',
        },

        checkedAt,
      };
    }

    const start = performance.now();

    try {
      const response = await apiClient.get('/health', {
        timeout: 3000,
      });

      const latencyMs = Math.round(performance.now() - start);

      return {
        frontend: {
          status: 'connected',
          label: 'Operational',
          mode: 'Live API',
          version: '1.0.0',
        },

        backend: {
          status: 'connected',
          label: 'Connected',
          endpoint: `${API_BASE_URL}/health`,
          latencyMs,
          message:
            response.data?.message ||
            'Flask API health endpoint responded normally.',
        },

        checkedAt,
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);

      return {
        frontend: {
          status: 'connected',
          label: 'Operational',
          mode: 'Live API (Fallback Ready)',
          version: '1.0.0',
        },

        backend: {
          status: 'disconnected',
          label: 'Disconnected',
          endpoint: `${API_BASE_URL}/health`,
          latencyMs,
          message:
            err?.message ||
            'Unable to reach backend health endpoint. Verify the Flask server is running and CORS is enabled.',
        },

        checkedAt,
      };
    }
  },
};

export default imageService;
