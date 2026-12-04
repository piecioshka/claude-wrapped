import { afterEach, describe, expect, it, vi } from 'vitest';
import { localDay, localHour } from './local-time.ts';

describe('local time', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('puts work after local midnight on the next calendar day', () => {
    vi.stubEnv('TZ', 'Europe/Warsaw');
    expect(localDay('2026-03-01T23:30:00Z')).toBe('2026-03-02');
    expect(localHour('2026-03-01T23:30:00Z')).toBe(0);
  });

  it('keeps the UTC day in UTC', () => {
    vi.stubEnv('TZ', 'UTC');
    expect(localDay('2026-03-01T23:30:00Z')).toBe('2026-03-01');
    expect(localHour('2026-03-01T23:30:00Z')).toBe(23);
  });

  it('pads single digit months and days', () => {
    vi.stubEnv('TZ', 'UTC');
    expect(localDay('2026-01-05T10:00:00Z')).toBe('2026-01-05');
  });
});
