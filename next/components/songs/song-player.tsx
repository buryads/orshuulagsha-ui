'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useTranslations } from 'next-intl';
import type { SubtitleCue } from '@/lib/srt';
import { formatCueTime } from '@/lib/srt';

export interface SongPlayerProps {
  title: string;
  webm: string | null;
  mp3: string | null;
  cues: SubtitleCue[];
}

export function SongPlayer({
  title,
  webm,
  mp3,
  cues,
}: SongPlayerProps): ReactElement {
  const t = useTranslations('songs');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeCueRef = useRef<HTMLButtonElement | null>(null);
  const [activeStartMs, setActiveStartMs] = useState<number | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      const currentMs = audio.currentTime * 1000;
      const matched = cues.find(
        (cue) => currentMs >= cue.startMs && currentMs <= cue.endMs,
      );
      setActiveStartMs(matched?.startMs ?? null);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, [cues]);

  useEffect(() => {
    if (activeStartMs !== null && activeCueRef.current) {
      activeCueRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeStartMs]);

  function handleCueClick(startMs: number): void {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = startMs / 1000;
    setActiveStartMs(startMs);
    audio.play().catch(() => undefined);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {(webm || mp3) && (
        <div
          className="card"
          style={{
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <audio
            ref={audioRef}
            controls
            preload="metadata"
            aria-label={title}
            style={{ width: '100%' }}
          >
            {webm && <source src={webm} type="audio/webm" />}
            {mp3 && <source src={mp3} type="audio/mpeg" />}
          </audio>
          {cues.length > 0 && (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              {t('clickLineHint')}
            </p>
          )}
        </div>
      )}

      {cues.length > 0 && (
        <section
          aria-label={t('lyrics')}
          className="card"
          style={{
            padding: 12,
            maxHeight: 520,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {cues.map((cue) => {
            const isActive = cue.startMs === activeStartMs;
            return (
              <button
                key={`${cue.index}-${cue.startMs}`}
                ref={isActive ? activeCueRef : null}
                type="button"
                onClick={() => handleCueClick(cue.startMs)}
                aria-current={isActive ? 'true' : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  width: '100%',
                  textAlign: 'left',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: isActive
                    ? '1px solid var(--primary)'
                    : '1px solid transparent',
                  background: isActive ? 'var(--primary-50)' : 'transparent',
                  color: isActive ? 'var(--primary-700)' : 'var(--text)',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease, color 0.15s ease',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: isActive ? 'var(--primary-700)' : 'var(--text-soft)',
                    paddingTop: 3,
                    flexShrink: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCueTime(cue.startMs)}
                </span>
                <span
                  style={{
                    fontSize: 17,
                    lineHeight: 1.5,
                    fontWeight: isActive ? 700 : 500,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {cue.text}
                </span>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
