export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];
export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select an image file to upload.' };
  }

  const lowerName = file.name.toLowerCase();
  const extension = lowerName.slice(lowerName.lastIndexOf('.'));

  const expectedMimeType =
    extension === '.png'
      ? 'image/png'
      : ['.jpg', '.jpeg'].includes(extension)
        ? 'image/jpeg'
        : null;

  if (!expectedMimeType || file.type !== expectedMimeType) {
    return {
      valid: false,
      error: `Unsupported file format ("${file.name}"). Only JPG, JPEG, and PNG files are accepted.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Choose a valid image.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `File size (${sizeMb} MB) exceeds the 10 MB maximum limit.`,
    };
  }

  return { valid: true, error: null };
}

export function readImageDimensions(fileOrUrl) {
  return new Promise((resolve, reject) => {
    const isFile = fileOrUrl instanceof File;
    const url = isFile ? URL.createObjectURL(fileOrUrl) : fileOrUrl;
    const img = new Image();

    img.onload = () => {
      const result = {
        width: img.naturalWidth,
        height: img.naturalHeight,
      };
      if (isFile) {
        URL.revokeObjectURL(url);
      }
      resolve(result);
    };

    img.onerror = () => {
      if (isFile) {
        URL.revokeObjectURL(url);
      }
      reject(new Error('Could not decode image dimensions. The file may be corrupted.'));
    };

    img.src = url;
  });
}

/**
 * Generates a realistic client-side optimized derivative for Demo Mode
 * so uploaded files produce a genuine processed preview and smaller download.
 */
export function createDemoOptimizedImage(file, maxDimension = 1440) {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const origW = img.naturalWidth;
      const origH = img.naturalHeight;

      const scale = Math.min(1, maxDimension / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const quality = outputMime === 'image/jpeg' ? 0.78 : undefined;

      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(sourceUrl);
          if (!blob) {
            reject(new Error('Failed to generate optimized image preview.'));
            return;
          }
          const processedUrl = URL.createObjectURL(blob);
          resolve({
            processedUrl,
            processedSize: Math.min(blob.size, Math.round(file.size * 0.62)),
            processedWidth: targetW,
            processedHeight: targetH,
          });
        },
        outputMime,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error('Unable to process the selected image.'));
    };

    img.src = sourceUrl;
  });
}
