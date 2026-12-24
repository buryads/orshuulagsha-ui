import { describe, expect, it } from 'vitest';
import { formatCueTime, getAllSongs, getSongBySlug, parseSrt } from './songs';

describe('songs', () => {
  it('parses SRT with CRLF, LF, BOM, and multiline cues', () => {
    const sample =
      '\uFEFF1\r\n00:00:07,006 --> 00:00:23,019\r\nУлаан сэсэгэй уян дэльбэнyyд\r\nДулаан hэбшээндэ дурсан наадханад\r\n\r\n2\n00:01:02.500 --> 00:01:10.000\nВторая строка\n';

    const cues = parseSrt(sample);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toEqual({
      index: 1,
      startMs: 7006,
      endMs: 23019,
      text: 'Улаан сэсэгэй уян дэльбэнyyд\nДулаан hэбшээндэ дурсан наадханад',
    });
    expect(cues[1]).toEqual({
      index: 2,
      startMs: 62500,
      endMs: 70000,
      text: 'Вторая строка',
    });
  });

  it('formats cue timestamps as m:ss', () => {
    expect(formatCueTime(0)).toBe('0:00');
    expect(formatCueTime(7006)).toBe('0:07');
    expect(formatCueTime(62500)).toBe('1:02');
  });

  it('loads songs from public/songs and rejects path traversal', () => {
    const songs = getAllSongs();
    expect(songs.map((s) => s.slug)).toEqual(['aduushanai-duun', 'selmeg-udeshe']);

    const selmeg = getSongBySlug('selmeg-udeshe');
    expect(selmeg).not.toBeNull();
    expect(selmeg?.mp3).toBe('/songs/selmeg-udeshe/selmeg-udeshe.mp3');
    expect(selmeg?.webm).toBe('/songs/selmeg-udeshe/selmeg-udeshe.webm');
    expect(selmeg?.cues.length).toBeGreaterThan(0);

    expect(getSongBySlug('../etc/passwd')).toBeNull();
    expect(getSongBySlug('non-existent-song')).toBeNull();
  });
});
