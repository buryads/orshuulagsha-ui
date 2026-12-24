export interface SubtitleCue {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
}

function parseTimestampMs(raw: string): number | null {
  const match = raw.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const ms = Number((match[4] ?? '0').padEnd(3, '0'));
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}

export function parseSrt(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (lines.length < 2) continue;

    let timeLineIdx = 0;
    if (!lines[0]?.includes('-->')) {
      timeLineIdx = 1;
    }
    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [rawStart, rawEnd] = timeLine.split('-->');
    if (!rawStart || !rawEnd) continue;
    const startMs = parseTimestampMs(rawStart);
    const endMs = parseTimestampMs(rawEnd.trim().split(/\s+/)[0] ?? '');
    if (startMs === null || endMs === null) continue;

    const text = lines
      .slice(timeLineIdx + 1)
      .map((l) => l.trim())
      .join('\n')
      .trim();
    if (!text) continue;

    cues.push({
      index: cues.length + 1,
      startMs,
      endMs,
      text,
    });
  }

  return cues;
}

export function formatCueTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
