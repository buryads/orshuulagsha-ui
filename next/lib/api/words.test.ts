import { describe, expect, it } from 'vitest';
import { normalizeWordIdentifier } from './words';

describe('normalizeWordIdentifier', () => {
  it('keeps numeric IDs intact', () => {
    expect(normalizeWordIdentifier('12345')).toBe('12345');
  });

  it('keeps ASCII slugs intact', () => {
    expect(normalizeWordIdentifier('sain-baina')).toBe('sain-baina');
  });

  it('decodes percent-encoded slugs cleanly', () => {
    expect(normalizeWordIdentifier('%D1%81%D0%B0%D0%B9%D0%BD')).toBe('сайн');
  });

  it('handles malformed percent encoding without throwing', () => {
    expect(normalizeWordIdentifier('%E0%A4%A')).toBe('%E0%A4%A');
  });
});
