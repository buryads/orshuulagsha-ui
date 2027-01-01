import { afterEach, describe, expect, it } from 'vitest';
import { parseYandexMetrikaId, YandexMetrika } from './yandex-metrika';

describe('YandexMetrika', () => {
  const originalYmId = process.env.NEXT_PUBLIC_YM_ID;

  afterEach(() => {
    if (originalYmId === undefined) {
      delete process.env.NEXT_PUBLIC_YM_ID;
    } else {
      process.env.NEXT_PUBLIC_YM_ID = originalYmId;
    }
  });

  it('validates numeric counter IDs and rejects invalid or unsafe strings', () => {
    expect(parseYandexMetrikaId('98765432')).toBe('98765432');
    expect(parseYandexMetrikaId('  123456  ')).toBe('123456');
    expect(parseYandexMetrikaId(undefined)).toBeNull();
    expect(parseYandexMetrikaId('')).toBeNull();
    expect(parseYandexMetrikaId('   ')).toBeNull();
    expect(parseYandexMetrikaId('123abc')).toBeNull();
    expect(parseYandexMetrikaId('-12345')).toBeNull();
    expect(parseYandexMetrikaId('123);alert(1)//')).toBeNull();
  });

  it('renders null when NEXT_PUBLIC_YM_ID is unset or invalid and renders script when valid', () => {
    delete process.env.NEXT_PUBLIC_YM_ID;
    expect(YandexMetrika()).toBeNull();

    process.env.NEXT_PUBLIC_YM_ID = 'not-a-number';
    expect(YandexMetrika()).toBeNull();

    process.env.NEXT_PUBLIC_YM_ID = '99112233';
    const element = YandexMetrika();
    expect(element).not.toBeNull();
  });
});
