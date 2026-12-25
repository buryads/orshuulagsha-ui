import { describe, expect, it, vi, beforeEach } from 'vitest';
import { buildWord, whyWrong } from './morphology';
import * as client from './client';

describe('morphology api', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes latin h and sends noun features to /api/morphology/build', async () => {
    const spy = vi.spyOn(client, 'apiCall').mockResolvedValue({
      surface: 'уһанда',
      forms: ['уһанда'],
      tags: 'уһан+N+Sg+Dat',
      confirmed: true,
      source: 'GiellaLT lang-bxr (UiT), GPL-3.0',
    });

    const res = await buildWord({
      lemma: ' уhан ',
      pos: 'noun',
      case: 'dat',
      number: 'sg',
    });

    expect(spy).toHaveBeenCalledWith('POST', '/api/morphology/build', {
      data: { lemma: 'уһан', pos: 'noun', case: 'dat', number: 'sg' },
    });
    expect(res.surface).toBe('уһанда');
    expect(res.confirmed).toBe(true);
  });

  it('sends verb features without noun fields to /api/morphology/build', async () => {
    const spy = vi.spyOn(client, 'apiCall').mockResolvedValue({
      surface: 'ябанаб',
      forms: ['ябанаб'],
      tags: 'ябаха+V+IV+Ind+Prs+Sg1',
      confirmed: true,
      source: 'GiellaLT lang-bxr (UiT), GPL-3.0',
    });

    await buildWord({
      lemma: 'ябаха',
      pos: 'verb',
      form: 'prs',
      person: '1sg',
    });

    expect(spy).toHaveBeenCalledWith('POST', '/api/morphology/build', {
      data: { lemma: 'ябаха', pos: 'verb', form: 'prs', person: '1sg' },
    });
  });

  it('normalizes inputs and sends locale to /api/morphology/why-wrong', async () => {
    const spy = vi.spyOn(client, 'apiCall').mockResolvedValue({
      kind: 'case_mismatch',
      expected: 'гэртэ',
      actual: 'гэрэй',
      expected_analysis: { word: 'гэртэ', analyses: [] },
      actual_analysis: { word: 'гэрэй', analyses: [] },
      hint: 'Case mismatch',
      source: 'GiellaLT lang-bxr (UiT), GPL-3.0',
    });

    const res = await whyWrong('гэрhээ', 'гэрэй', 'ru');

    expect(spy).toHaveBeenCalledWith('POST', '/api/morphology/why-wrong', {
      data: { expected: 'гэрһээ', actual: 'гэрэй', locale: 'ru' },
    });
    expect(res.kind).toBe('case_mismatch');
  });
});
