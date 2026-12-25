import { describe, it, expect } from 'vitest';

import {
  MAX_FILE_SIZE_BYTES,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  validateImageFile,
} from './fileValidation';

function createMockFile(name, type, size) {
  return {
    name,
    type,
    size,
  };
}

describe('Image upload constants', () => {
  it('sets the maximum upload size to 10 MB', () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(10 * 1024 * 1024);
  });

  it('allows JPEG and PNG MIME types', () => {
    expect(ALLOWED_MIME_TYPES).toEqual([
      'image/jpeg',
      'image/png',
    ]);
  });

  it('allows JPG, JPEG and PNG extensions', () => {
    expect(ALLOWED_EXTENSIONS).toEqual([
      '.jpg',
      '.jpeg',
      '.png',
    ]);
  });
});

describe('validateImageFile', () => {
  it('rejects when no file is selected', () => {
    const result = validateImageFile(null);

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Please select an image file to upload.');
  });

  it('accepts a valid JPG image', () => {
    const file = createMockFile('photo.jpg', 'image/jpeg', 1024);

    expect(validateImageFile(file)).toEqual({
      valid: true,
      error: null,
    });
  });

  it('accepts a valid PNG image', () => {
    const file = createMockFile('photo.png', 'image/png', 2048);

    expect(validateImageFile(file).valid).toBe(true);
  });

  it('accepts a valid JPEG extension', () => {
    const file = createMockFile('photo.jpeg', 'image/jpeg', 2048);

    expect(validateImageFile(file).valid).toBe(true);
  });

  it('rejects unsupported file formats', () => {
    const file = createMockFile('document.pdf', 'application/pdf', 1024);

    expect(validateImageFile(file).valid).toBe(false);
    expect(validateImageFile(file).error).toContain('Unsupported file format');
  });

  it('rejects files with mismatched extensions and MIME types', () => {
    const file = createMockFile('photo.png', 'image/jpeg', 1024);

    expect(validateImageFile(file).valid).toBe(false);
  });

  it('rejects empty files', () => {
    const file = createMockFile('empty.jpg', 'image/jpeg', 0);

    expect(validateImageFile(file).valid).toBe(false);
    expect(validateImageFile(file).error).toContain('file is empty');
  });

  it('rejects files larger than 10 MB', () => {
    const file = createMockFile(
      'large.jpg',
      'image/jpeg',
      MAX_FILE_SIZE_BYTES + 1
    );

    expect(validateImageFile(file).valid).toBe(false);
    expect(validateImageFile(file).error).toContain('exceeds the 10 MB');
  });

  it('accepts files exactly 10 MB in size', () => {
    const file = createMockFile(
      'maximum.jpg',
      'image/jpeg',
      MAX_FILE_SIZE_BYTES
    );

    expect(validateImageFile(file).valid).toBe(true);
  });

  it('accepts uppercase file extensions', () => {
    const file = createMockFile('PHOTO.JPG', 'image/jpeg', 1024);

    expect(validateImageFile(file).valid).toBe(true);
  });
});
