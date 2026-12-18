import canyonOriginal from '../assets/samples/canyon-sunset-original.jpg';
import canyonProcessed from '../assets/samples/canyon-sunset-processed.jpg';
import botanicalOriginal from '../assets/samples/botanical-arch-original.png';
import botanicalProcessed from '../assets/samples/botanical-arch-processed.png';
import editorialOriginal from '../assets/samples/editorial-facade-original.jpg';
import editorialProcessed from '../assets/samples/editorial-facade-processed.jpg';
import ceramicsOriginal from '../assets/samples/plum-ceramics-original.png';
import ceramicsProcessed from '../assets/samples/plum-ceramics-processed.png';
import studioOriginal from '../assets/samples/studio-spheres-original.jpg';
import studioProcessed from '../assets/samples/studio-spheres-processed.jpg';
import dunesOriginal from '../assets/samples/terracotta-dunes-original.jpg';
import dunesProcessed from '../assets/samples/terracotta-dunes-processed.jpg';

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

export const INITIAL_MOCK_IMAGES = [
  {
    id: 'img-101',
    filename: 'canyon-sunset-hero.jpg',
    format: 'JPEG',
    status: 'completed',
    uploadedAt: minsAgo(14),
    originalUrl: canyonOriginal,
    processedUrl: canyonProcessed,
    originalSize: 2840000,
    processedSize: 642000,
    originalWidth: 2400,
    originalHeight: 1500,
    processedWidth: 1600,
    processedHeight: 1000,
    processingTimeMs: 1180,
    errorMessage: null,
  },
  {
    id: 'img-102',
    filename: 'botanical-arch-campaign.png',
    format: 'PNG',
    status: 'completed',
    uploadedAt: minsAgo(48),
    originalUrl: botanicalOriginal,
    processedUrl: botanicalProcessed,
    originalSize: 4120000,
    processedSize: 1090000,
    originalWidth: 2048,
    originalHeight: 1280,
    processedWidth: 1440,
    processedHeight: 900,
    processingTimeMs: 1640,
    errorMessage: null,
  },
  {
    id: 'img-103',
    filename: 'editorial-facade-lookbook.jpg',
    format: 'JPEG',
    status: 'processing',
    uploadedAt: minsAgo(3),
    originalUrl: editorialOriginal,
    processedUrl: null,
    originalSize: 3450000,
    processedSize: null,
    originalWidth: 2400,
    originalHeight: 1500,
    processedWidth: null,
    processedHeight: null,
    processingTimeMs: null,
    errorMessage: null,
  },
  {
    id: 'img-104',
    filename: 'plum-ceramics-catalog.png',
    format: 'PNG',
    status: 'completed',
    uploadedAt: hoursAgo(3),
    originalUrl: ceramicsOriginal,
    processedUrl: ceramicsProcessed,
    originalSize: 1960000,
    processedSize: 498000,
    originalWidth: 1800,
    originalHeight: 1125,
    processedWidth: 1280,
    processedHeight: 800,
    processingTimeMs: 920,
    errorMessage: null,
  },
  {
    id: 'img-105',
    filename: 'studio-spheres-banner.jpg',
    format: 'JPEG',
    status: 'failed',
    uploadedAt: hoursAgo(5),
    originalUrl: studioOriginal,
    processedUrl: null,
    originalSize: 5210000,
    processedSize: null,
    originalWidth: 3200,
    originalHeight: 2000,
    processedWidth: null,
    processedHeight: null,
    processingTimeMs: 410,
    errorMessage: 'Pipeline worker timeout while decoding embedded ICC color profile.',
  },
  {
    id: 'img-106',
    filename: 'terracotta-dunes-spread.jpg',
    format: 'JPEG',
    status: 'completed',
    uploadedAt: hoursAgo(18),
    originalUrl: dunesOriginal,
    processedUrl: dunesProcessed,
    originalSize: 2390000,
    processedSize: 548000,
    originalWidth: 2000,
    originalHeight: 1250,
    processedWidth: 1440,
    processedHeight: 900,
    processingTimeMs: 1050,
    errorMessage: null,
  },
];

export const MOCK_PROCESSING_FALLBACKS = {
  'img-103': {
    processedUrl: editorialProcessed,
    processedSize: 814000,
    processedWidth: 1600,
    processedHeight: 1000,
    processingTimeMs: 1320,
  },
  'img-105': {
    processedUrl: studioProcessed,
    processedSize: 985000,
    processedWidth: 1600,
    processedHeight: 1000,
    processingTimeMs: 1490,
  },
};
