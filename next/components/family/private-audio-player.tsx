'use client';

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Icon } from '@/components/ui/icon';
import { fetchFamilyAudioBlobUrl } from '@/lib/api/family';
import { formatDuration } from '@/lib/studio/audio';

export interface PrivateAudioPlayerProps {
  audioPath: string;
  durationMs?: number | null;
  playLabel: string;
  pauseLabel: string;
  loadingLabel: string;
  errorLabel: string;
}

export function PrivateAudioPlayer({
  audioPath,
  durationMs,
  playLabel,
  pauseLabel,
  loadingLabel,
  errorLabel,
}: PrivateAudioPlayerProps): ReactElement {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const blobUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      audioRef.current?.pause();
      audioRef.current = null;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [audioPath]);

  const toggle = useCallback(async () => {
    if (loading) return;

    if (audioRef.current && playing) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }

    if (audioRef.current && !playing) {
      try {
        await audioRef.current.play();
        if (mountedRef.current) setPlaying(true);
      } catch {
        audioRef.current = null;
        if (mountedRef.current) setError(true);
      }
      return;
    }

    setLoading(true);
    setError(false);
    try {
      let objectUrl = blobUrlRef.current;
      let freshlyCreated = false;
      if (!objectUrl) {
        objectUrl = await fetchFamilyAudioBlobUrl(audioPath);
        freshlyCreated = true;
      }
      if (!mountedRef.current) {
        if (freshlyCreated) URL.revokeObjectURL(objectUrl);
        return;
      }
      blobUrlRef.current = objectUrl;
      const audio = new Audio(objectUrl);
      audio.onended = () => {
        if (mountedRef.current) setPlaying(false);
      };
      audio.onerror = () => {
        audioRef.current = null;
        if (mountedRef.current) {
          setPlaying(false);
          setError(true);
        }
      };
      audioRef.current = audio;
      await audio.play();
      if (!mountedRef.current) {
        audio.pause();
        audioRef.current = null;
        return;
      }
      setPlaying(true);
    } catch {
      audioRef.current = null;
      if (mountedRef.current) setError(true);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [audioPath, loading, playing]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <button
        type="button"
        className={playing ? 'btn btn-primary' : 'btn btn-secondary'}
        style={{ minHeight: 48, padding: '10px 18px', fontSize: 15, fontWeight: 600 }}
        onClick={() => void toggle()}
        disabled={loading}
      >
        <Icon name={playing ? 'volume' : 'play'} size={18} />
        {loading ? loadingLabel : playing ? pauseLabel : playLabel}
      </button>
      {durationMs != null && durationMs > 0 && (
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
          {formatDuration(durationMs)}
        </span>
      )}
      {error && (
        <span role="alert" style={{ fontSize: 13, color: 'var(--tertiary-700)' }}>
          {errorLabel}
        </span>
      )}
    </div>
  );
}
