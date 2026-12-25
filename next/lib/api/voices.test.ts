import { describe, expect, it } from 'vitest';
import {
  buildDistrictShareUrl,
  dialectGroupLabel,
  filterDistrictsByDialect,
  type DistrictSummary,
} from './voices';

const SAMPLE_DISTRICTS: DistrictSummary[] = [
  {
    slug: 'aginsky',
    name: 'Агинский Бурятский округ',
    dialect_group: 'aga',
    recordings_count: 12,
    speakers_count: 4,
    meets_speaker_threshold: true,
  },
  {
    slug: 'khorinsky',
    name: 'Хоринский район',
    dialect_group: 'khori',
    recordings_count: 5,
    speakers_count: null,
    meets_speaker_threshold: false,
  },
  {
    slug: 'tunkinsky',
    name: 'Тункинский район',
    dialect_group: 'tunka_oka',
    recordings_count: 0,
    speakers_count: null,
    meets_speaker_threshold: false,
  },
];

describe('voices helpers', () => {
  it('filters districts by dialect group or returns all', () => {
    expect(filterDistrictsByDialect(SAMPLE_DISTRICTS, 'all')).toHaveLength(3);
    expect(filterDistrictsByDialect(SAMPLE_DISTRICTS, 'aga').map((d) => d.slug)).toEqual(['aginsky']);
    expect(filterDistrictsByDialect(SAMPLE_DISTRICTS, 'western')).toEqual([]);
  });

  it('builds a shareable district URL with locale and encoded slug', () => {
    expect(buildDistrictShareUrl('https://buryads.com/', 'ru', 'aginsky')).toBe(
      'https://buryads.com/ru/voices?district=aginsky',
    );
    expect(buildDistrictShareUrl('https://buryads.com', 'bur', 'ust-orda')).toBe(
      'https://buryads.com/bur/voices?district=ust-orda',
    );
  });

  it('selects localized dialect group label', () => {
    const meta = { name_ru: 'Агинский', name_en: 'Aga', name_bur: 'Ага' };
    expect(dialectGroupLabel(meta, 'ru')).toBe('Агинский');
    expect(dialectGroupLabel(meta, 'en')).toBe('Aga');
    expect(dialectGroupLabel(meta, 'bur')).toBe('Ага');
  });
});
