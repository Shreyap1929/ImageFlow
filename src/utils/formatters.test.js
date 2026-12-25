import { describe, it, expect } from 'vitest';

import {
  formatBytes,
  formatDimensions,
  calculateSavingsPercent,
  formatDateTime,
  formatRelativeTime,
} from './formatters';

describe('formatBytes', () => {
  it('formats bytes correctly', () => {
    expect(formatBytes(500)).toBe('500 B');
  });

  it('formats kilobytes correctly', () => {
    expect(formatBytes(2048)).toBe('2.0 KB');
  });

  it('formats megabytes correctly', () => {
    expect(formatBytes(1048576)).toBe('1.00 MB');
  });

  it('handles missing or invalid values', () => {
    expect(formatBytes(null)).toBe('\u2014');
    expect(formatBytes(undefined)).toBe('\u2014');
    expect(formatBytes(NaN)).toBe('\u2014');
  });
});

describe('formatDimensions', () => {
  it('formats image dimensions correctly', () => {
    expect(formatDimensions(1920, 1080)).toBe('1920 \u00D7 1080 px');
  });

  it('handles missing dimensions', () => {
    expect(formatDimensions(0, 1080)).toBe('\u2014');
    expect(formatDimensions(1920, 0)).toBe('\u2014');
  });
});

describe('calculateSavingsPercent', () => {
  it('calculates image compression savings', () => {
    expect(calculateSavingsPercent(1000, 500)).toBe(50);
  });

  it('returns zero when there are no savings', () => {
    expect(calculateSavingsPercent(1000, 1000)).toBe(0);
  });

  it('returns zero when processed image is larger', () => {
    expect(calculateSavingsPercent(1000, 1200)).toBe(0);
  });

  it('handles missing sizes', () => {
    expect(calculateSavingsPercent(0, 500)).toBe(0);
  });
});

describe('formatDateTime', () => {
  it('formats a valid date', () => {
    expect(formatDateTime('2026-12-25T10:00:00Z')).toContain('Dec 25, 2026');
  });

  it('handles missing or invalid dates', () => {
    expect(formatDateTime(null)).toBe('\u2014');
    expect(formatDateTime('invalid-date')).toBe('\u2014');
  });
});

describe('formatRelativeTime', () => {
  it('returns Just now for a recent date', () => {
    const now = new Date().toISOString();
    expect(formatRelativeTime(now)).toBe('Just now');
  });

  it('handles missing or invalid dates', () => {
    expect(formatRelativeTime(null)).toBe('\u2014');
    expect(formatRelativeTime('invalid-date')).toBe('\u2014');
  });
});
