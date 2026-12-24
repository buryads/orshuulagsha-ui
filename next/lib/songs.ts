import fs from 'fs';
import path from 'path';
import { formatCueTime, parseSrt, type SubtitleCue } from './srt';

export { formatCueTime, parseSrt, type SubtitleCue };

export interface SongSummary {
  slug: string;
  title: string;
  subtitle?: string;
  hasSubtitles: boolean;
}

export interface SongDetail extends SongSummary {
  webm: string | null;
  mp3: string | null;
  cues: SubtitleCue[];
}

const SONG_TITLES: Record<string, { title: string; subtitle: string }> = {
  'aduushanai-duun': {
    title: 'Адуушанай дуун',
    subtitle: 'Aduushanai duun',
  },
  'selmeg-udeshe': {
    title: 'Сэлмэг үдэшэ',
    subtitle: 'Selmeg udeshe',
  },
};

function formatSlugTitle(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function getSongsDir(): string {
  return path.join(process.cwd(), 'public', 'songs');
}

function readSongFolders(): string[] {
  const dir = getSongsDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

export function getAllSongs(): SongSummary[] {
  const dir = getSongsDir();
  return readSongFolders().map((slug) => {
    const files = fs.readdirSync(path.join(dir, slug));
    const meta = SONG_TITLES[slug];
    return {
      slug,
      title: meta?.title ?? formatSlugTitle(slug),
      subtitle: meta?.subtitle,
      hasSubtitles: files.some((f) => f.endsWith('.srt')),
    };
  });
}

export function getSongBySlug(slug: string): SongDetail | null {
  const folders = readSongFolders();
  if (!folders.includes(slug)) return null;

  const songDir = path.join(getSongsDir(), slug);
  const files = fs.readdirSync(songDir);
  const webmFile = files.find((f) => f.endsWith('.webm')) ?? null;
  const mp3File = files.find((f) => f.endsWith('.mp3')) ?? null;
  const srtFile = files.find((f) => f.endsWith('.srt')) ?? null;

  let cues: SubtitleCue[] = [];
  if (srtFile) {
    const raw = fs.readFileSync(path.join(songDir, srtFile), 'utf8');
    cues = parseSrt(raw);
  }

  const meta = SONG_TITLES[slug];
  return {
    slug,
    title: meta?.title ?? formatSlugTitle(slug),
    subtitle: meta?.subtitle,
    hasSubtitles: cues.length > 0,
    webm: webmFile ? `/songs/${encodeURIComponent(slug)}/${encodeURIComponent(webmFile)}` : null,
    mp3: mp3File ? `/songs/${encodeURIComponent(slug)}/${encodeURIComponent(mp3File)}` : null,
    cues,
  };
}
