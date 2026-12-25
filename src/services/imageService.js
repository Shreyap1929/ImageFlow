
import apiClient, { API_BASE_URL, IS_DEMO_MODE } from './apiClient';
import { INITIAL_MOCK_IMAGES, MOCK_PROCESSING_FALLBACKS } from './mockData';
import {
  createDemoOptimizedImage,
  readImageDimensions,
} from '../utils/fileValidation';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let demoImagesStore = [...INITIAL_MOCK_IMAGES];

const SERVERLESS_API_URL = import.meta.env.VITE_UPLOAD_API_URL;

// --------------------------------------------------
// NORMALIZE FLASK API RESPONSE
// --------------------------------------------------

const normalizeImage = (item) => {
  if (!item) return null;

  const baseUrl = API_BASE_URL.replace(/\/+$/, '');

  const makeUrl = (path) => {
    if (!path) return null;

    if (
      path.startsWith('http://') ||
      path.startsWith('https://')
    ) {
      return path;
    }

    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const filename = item.filename || '';

  return {
    ...item,
    id: item.id,
    filename,
    status: item.status === 'processed' ? 'completed' : item.status,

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

    originalUrl: makeUrl(
      item.original_url || item.originalUrl
    ),

    processedUrl: makeUrl(
      item.processed_url || item.processedUrl
    ),

    processingTimeMs:
      typeof item.processing_time === 'number'
        ? Math.round(item.processing_time * 1000)
        : item.processingTimeMs ?? null,

    uploadedAt: item.uploaded_at || item.uploadedAt || null,

    errorMessage: item.error || item.errorMessage || null,
  };
};

// --------------------------------------------------
// NORMALIZE AWS SERVERLESS RESPONSE
// --------------------------------------------------

const normalizeServerlessImage = (item) => {
  const filename =
    item.key?.split('/').pop() || 'processed-image.jpg';

  return {
    id: item.key,

    filename,

    status: 'completed',

    format:
      filename.split('.').pop()?.toUpperCase() || 'JPEG',

    originalSize: item.originalSize ?? null,

    processedSize: item.size ?? null,

    originalWidth: null,
    originalHeight: null,

    processedWidth: null,
    processedHeight: null,

    originalUrl: item.originalUrl || null,

    processedUrl: item.url || null,

    processingTimeMs: null,

    uploadedAt: item.lastModified || null,

    errorMessage: null,

    s3Key: item.key,
  };
};

// --------------------------------------------------
// IMAGE SERVICE
// --------------------------------------------------

export const imageService = {

  isDemoMode() {
    return IS_DEMO_MODE;
  },

  getConfiguredBaseUrl() {
    return API_BASE_URL;
  },

  // --------------------------------------------------
  // GET IMAGES
  // DEMO MODE / AWS SERVERLESS / FLASK
  // --------------------------------------------------

  async listImages() {

    if (IS_DEMO_MODE) {
      await delay(140);
      return [...demoImagesStore];
    }

    // Fetch images from AWS serverless API
    if (SERVERLESS_API_URL) {

      const response = await fetch(
        `${SERVERLESS_API_URL.replace(/\/+$/, '')}/processed-images`,
        {
          method: 'GET',
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          `Could not load processed images: ${response.status} ${errorText}`
        );
      }

      const data = await response.json();

      return (data.images || []).map(
        normalizeServerlessImage
      );
    }

    // Existing Flask backend
    const response = await apiClient.get('/images');

    const images = response.data?.images ?? [];

    return images.map(normalizeImage);
  },

  // --------------------------------------------------
  // GET IMAGE DETAILS - EXISTING FLASK BACKEND
  // --------------------------------------------------

  async getImageById(id) {

    if (IS_DEMO_MODE) {
      await delay(100);

      return (
        demoImagesStore.find((item) => item.id === id) || null
      );
    }

    const response = await apiClient.get(
      `/images/${encodeURIComponent(id)}`
    );

    return normalizeImage(
      response.data?.image ?? response.data
    );
  },

  // --------------------------------------------------
  // SERVERLESS UPLOAD - API GATEWAY + S3
  // --------------------------------------------------

  async uploadImageServerless(file, onProgress) {

    if (!SERVERLESS_API_URL) {
      throw new Error(
        'VITE_UPLOAD_API_URL is not configured.'
      );
    }

    // Request a temporary upload URL from API Gateway
    const response = await fetch(
      `${SERVERLESS_API_URL.replace(/\/+$/, '')}/generate-upload-url`,
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          filename: file.name,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Could not generate upload URL: ${response.status} ${errorText}`
      );
    }

    const data = await response.json();

    if (!data.uploadUrl || !data.key) {
      throw new Error(
        'Invalid response from upload URL Lambda.'
      );
    }

    // Upload original image directly to private S3 bucket
    const uploadResponse = await fetch(data.uploadUrl, {
      method: 'PUT',

      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },

      body: file,
    });

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();

      throw new Error(
        `S3 upload failed: ${uploadResponse.status} ${errorText}`
      );
    }

    if (typeof onProgress === 'function') {
      onProgress(100);
    }

    // S3 event automatically invokes Image Processor Lambda
    return {
      id: data.key,

      filename: file.name,

      status: 'uploaded',

      format: file.type === 'image/png' ? 'PNG' : 'JPEG',

      originalSize: file.size,

      uploadedAt: new Date().toISOString(),

      originalUrl: null,

      processedUrl: null,

      processedSize: null,

      processingTimeMs: null,

      errorMessage: null,

      s3Key: data.key,
    };
  },

  // --------------------------------------------------
  // EXISTING FLASK / DEMO UPLOAD - PRESERVED
  // --------------------------------------------------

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

      const newRecord = {
        id: `img-${Date.now().toString(36)}`,

        filename: file.name,

        format: file.type === 'image/png' ? 'PNG' : 'JPEG',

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

        processingTimeMs: Math.round(
          performance.now() - start
        ),

        errorMessage: null,
      };

      demoImagesStore = [
        newRecord,
        ...demoImagesStore,
      ];

      return newRecord;
    }

    const formData = new FormData();

    formData.append('file', file);

    const response = await apiClient.post(
      '/images/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },

        onUploadProgress: (progressEvent) => {

          if (!onProgress || !progressEvent.total) return;

          const pct = Math.round(
            (progressEvent.loaded * 100) /
              progressEvent.total
          );

          onProgress(pct);
        },
      }
    );

    return normalizeImage(
      response.data?.image ?? response.data
    );
  },

  // --------------------------------------------------
  // RETRY PROCESSING - EXISTING FLASK BACKEND
  // --------------------------------------------------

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

          processedUrl:
            fallback?.processedUrl || item.originalUrl,

          processedSize:
            fallback?.processedSize ||
            Math.round(item.originalSize * 0.42),

          processedWidth:
            fallback?.processedWidth || item.originalWidth,

          processedHeight:
            fallback?.processedHeight || item.originalHeight,

          processingTimeMs:
            fallback?.processingTimeMs || 1120,

          errorMessage: null,
        };

        return updated;
      });

      return updated;
    }

    const response = await apiClient.post(
      `/images/${encodeURIComponent(id)}/retry`
    );

    return normalizeImage(
      response.data?.image ?? response.data
    );
  },

  // --------------------------------------------------
  // COMPLETE DEMO PROCESSING
  // --------------------------------------------------

  async completeDemoProcessing(id) {

    if (!IS_DEMO_MODE) return null;

    const fallback = MOCK_PROCESSING_FALLBACKS[id];

    let updated = null;

    demoImagesStore = demoImagesStore.map((item) => {

      if (
        item.id !== id ||
        item.status !== 'processing'
      ) {
        return item;
      }

      updated = {
        ...item,

        status: 'completed',

        processedUrl:
          fallback?.processedUrl || item.originalUrl,

        processedSize:
          fallback?.processedSize ||
          Math.round(item.originalSize * 0.4),

        processedWidth:
          fallback?.processedWidth || item.originalWidth,

        processedHeight:
          fallback?.processedHeight || item.originalHeight,

        processingTimeMs:
          fallback?.processingTimeMs || 1320,

        errorMessage: null,
      };

      return updated;
    });

    return updated;
  },

  // --------------------------------------------------
  // EXISTING FLASK HEALTH CHECK
  // --------------------------------------------------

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

      const latencyMs = Math.round(
        performance.now() - start
      );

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

      const latencyMs = Math.round(
        performance.now() - start
      );

      return {
        frontend: {
          status: 'connected',
          label: 'Operational',
          mode: 'Live API (Fallback Ready)',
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
