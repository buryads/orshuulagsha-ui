import { describe, expect, it, vi, beforeEach } from 'vitest';

const apiCallMock = vi.fn();

vi.mock('./client', () => ({
  apiCall: (...args: unknown[]) => apiCallMock(...args),
  resolveApiUrl: (p: string) => `https://api.example.test${p}`,
}));

vi.mock('./cookies', () => ({
  getAuthToken: () => 'test-jwt-token',
}));

import {
  fetchFamilyAudioBlobUrl,
  localizedPromptHint,
  localizedPromptTitle,
  uploadFamilyRecording,
  type FamilyPrompt,
} from './family';

const samplePrompt: FamilyPrompt = {
  id: 1,
  slug: 'tea-with-milk',
  title_ru: 'Русский вопрос',
  title_en: 'English question',
  title_bur: 'Буряад асуудал',
  hint_ru: 'Подсказка',
  hint_en: 'Hint',
  hint_bur: 'Зүбшэл',
  week_order: 1,
};

describe('family api helpers', () => {
  beforeEach(() => {
    apiCallMock.mockReset();
  });

  it('selects localized prompt title and hint with ru fallback', () => {
    expect(localizedPromptTitle(samplePrompt, 'ru')).toBe('Русский вопрос');
    expect(localizedPromptTitle(samplePrompt, 'en')).toBe('English question');
    expect(localizedPromptTitle(samplePrompt, 'bur')).toBe('Буряад асуудал');
    expect(localizedPromptHint(samplePrompt, 'bur')).toBe('Зүбшэл');
  });

  it('serializes multipart FormData with consent flags when uploading', async () => {
    apiCallMock.mockResolvedValueOnce({ data: { uuid: 'u-1' } });
    const blob = new Blob(['audio'], { type: 'audio/webm' });

    await uploadFamilyRecording({
      file: blob,
      filename: 'voice.webm',
      speakerLabel: ' Бабушка ',
      speakerConsent: true,
      publicConsent: false,
      promptId: 1,
      district: 'khorinsky',
      durationMs: 3200,
    });

    expect(apiCallMock).toHaveBeenCalledTimes(1);
    const [method, url, config] = apiCallMock.mock.calls[0] as [
      string,
      string,
      { data: FormData },
    ];
    expect(method).toBe('POST');
    expect(url).toBe('/api/family/recordings');
    expect(config.data).toBeInstanceOf(FormData);
    expect(config.data.get('speaker_label')).toBe('Бабушка');
    expect(config.data.get('speaker_consent')).toBe('1');
    expect(config.data.get('public_consent')).toBe('0');
    expect(config.data.get('prompt_id')).toBe('1');
    expect(config.data.get('district')).toBe('khorinsky');
    expect(config.data.get('duration_ms')).toBe('3200');
  });

  it('fetches private audio stream with Bearer token and returns blob URL', async () => {
    const fakeBlob = new Blob(['ogg-bytes'], { type: 'audio/ogg' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(fakeBlob, { status: 200 }),
    );
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:https://api.example.test/123');

    const objectUrl = await fetchFamilyAudioBlobUrl('/api/family/recordings/abc/audio');

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.example.test/api/family/recordings/abc/audio',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        headers: { Authorization: 'Bearer test-jwt-token' },
      }),
    );
    expect(objectUrl).toBe('blob:https://api.example.test/123');

    fetchSpy.mockRestore();
    createUrlSpy.mockRestore();
  });
});
