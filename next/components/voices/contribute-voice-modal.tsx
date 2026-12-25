'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useAudioRecorder } from '@/components/audio/use-audio-recorder';
import { getAuthToken } from '@/lib/api/cookies';
import {
  contributeVoiceSample,
  type DistrictSummary,
  type StarterWord,
} from '@/lib/api/voices';

const MAX_RECORD_MS = 10_000;

export interface ContributeVoiceModalProps {
  open: boolean;
  onClose: () => void;
  districts: DistrictSummary[];
  starterWords: StarterWord[];
  initialDistrict: string;
}

function extensionForMime(mime: string): string {
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
  if (mime.includes('mpeg')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  return 'webm';
}

export function ContributeVoiceModal({
  open,
  onClose,
  districts,
  starterWords,
  initialDistrict,
}: ContributeVoiceModalProps): ReactElement | null {
  const t = useTranslations('voices');
  const locale = useLocale();
  const recorder = useAudioRecorder();

  const [signedIn, setSignedIn] = useState(false);
  const [district, setDistrict] = useState(initialDistrict || districts[0]?.slug || 'ulan-ude');
  const [wordText, setWordText] = useState(starterWords[0]?.bur ?? 'Сайн байна');
  const [displayName, setDisplayName] = useState('');
  const [displayMode, setDisplayMode] = useState<'pseudonym' | 'name' | 'none'>('pseudonym');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSignedIn(Boolean(getAuthToken()));
    if (initialDistrict) {
      setDistrict(initialDistrict);
    }
    setSubmitted(false);
    setSubmitError(null);
  }, [open, initialDistrict]);

  useEffect(() => {
    if (recorder.phase === 'recording' && recorder.elapsedMs >= MAX_RECORD_MS) {
      recorder.stop();
    }
  }, [recorder]);

  if (!open) return null;

  const remainingSec = Math.max(0, Math.ceil((MAX_RECORD_MS - recorder.elapsedMs) / 1000));

  const handleClose = () => {
    if (recorder.phase === 'recording') {
      recorder.stop();
    }
    recorder.discard();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recorder.clip || !consent || !wordText.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const ext = extensionForMime(recorder.clip.mime);
      await contributeVoiceSample({
        file: recorder.clip.blob,
        filename: `voice-sample.${ext}`,
        word_text: wordText.trim(),
        district,
        public_consent: consent,
        display_name: displayMode === 'none' ? undefined : displayName.trim() || undefined,
        display_mode: displayMode,
        duration_ms: Math.min(MAX_RECORD_MS, Math.round(recorder.clip.durationMs)),
      });
      setSubmitted(true);
      recorder.discard();
    } catch {
      setSubmitError(t('modal.submitError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contribute-voice-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 520,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          background: 'var(--surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <h2 id="contribute-voice-title" style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            {t('modal.title')}
          </h2>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
            aria-label={t('modal.close')}
            style={{ padding: '6px 8px' }}
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>{t('modal.subtitle')}</p>

        {!signedIn ? (
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <p style={{ margin: 0, fontSize: 14 }}>{t('modal.signInPrompt')}</p>
            <div>
              <Link href="/signin" className="btn btn-primary" style={{ textDecoration: 'none' }}>
                {t('modal.signInButton')}
              </Link>
            </div>
          </div>
        ) : submitted ? (
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
              <Icon name="check" size={18} />
              <span>{t('modal.successTitle')}</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
              {t('modal.successBody')}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSubmitted(false)}
              >
                {t('modal.recordAnother')}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleClose}>
                {t('modal.close')}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
              {t('modal.districtLabel')}
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                  fontSize: 14,
                }}
              >
                {districts.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>{t('modal.wordLabel')}</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {starterWords.slice(0, 8).map((w) => {
                  const active = wordText === w.bur;
                  const gloss = locale === 'en' ? w.en : w.ru;
                  return (
                    <button
                      key={w.bur}
                      type="button"
                      onClick={() => setWordText(w.bur)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 999,
                        border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                        background: active ? 'var(--primary)' : 'var(--surface-2)',
                        color: active ? '#fff' : 'var(--text)',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                      title={gloss}
                    >
                      {w.bur}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={wordText}
                maxLength={120}
                onChange={(e) => setWordText(e.target.value)}
                placeholder={t('modal.wordPlaceholder')}
                required
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                  fontSize: 14,
                }}
              />
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{t('modal.recordLabel')}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {recorder.phase === 'recording'
                    ? t('modal.recordingCountdown', { seconds: remainingSec })
                    : t('modal.maxDuration')}
                </span>
              </div>

              {recorder.phase === 'recording' && (
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: 'var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(8, Math.round(recorder.level * 100))}%`,
                      height: '100%',
                      background: 'var(--primary)',
                      transition: 'width 80ms linear',
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {recorder.phase === 'idle' || recorder.phase === 'requesting' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={recorder.phase === 'requesting'}
                    onClick={() => void recorder.start()}
                  >
                    <Icon name="mic" size={16} /> {t('modal.startRecord')}
                  </button>
                ) : recorder.phase === 'recording' ? (
                  <button type="button" className="btn btn-primary" onClick={recorder.stop}>
                    {t('modal.stopRecord')}
                  </button>
                ) : (
                  <button type="button" className="btn btn-secondary" onClick={recorder.discard}>
                    {t('modal.rerecord')}
                  </button>
                )}

                <label
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  {t('modal.uploadFile')}
                  <input
                    type="file"
                    accept="audio/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) recorder.loadFile(f);
                    }}
                  />
                </label>
              </div>

              {recorder.clip && (
                <audio controls src={recorder.clip.url} style={{ width: '100%' }} />
              )}

              {recorder.error && (
                <p role="alert" style={{ margin: 0, fontSize: 12, color: '#DC2626' }}>
                  {t(`modal.errors.${recorder.error}`)}
                </p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                {t('modal.attributionMode')}
                <select
                  value={displayMode}
                  onChange={(e) => setDisplayMode(e.target.value as 'pseudonym' | 'name' | 'none')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                    color: 'var(--text)',
                    fontSize: 13,
                  }}
                >
                  <option value="pseudonym">{t('modal.modePseudonym')}</option>
                  <option value="name">{t('modal.modeName')}</option>
                  <option value="none">{t('modal.modeNone')}</option>
                </select>
              </label>

              {displayMode !== 'none' && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 600 }}>
                  {t('modal.displayNameLabel')}
                  <input
                    type="text"
                    value={displayName}
                    maxLength={40}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t('modal.displayNamePlaceholder')}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-2)',
                      color: 'var(--text)',
                      fontSize: 13,
                    }}
                  />
                </label>
              )}
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
                style={{ marginTop: 3 }}
              />
              <span>{t('modal.consentText')}</span>
            </label>

            {submitError && (
              <p role="alert" style={{ margin: 0, fontSize: 13, color: '#DC2626' }}>
                {submitError}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={handleClose}>
                {t('modal.close')}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !recorder.clip || !consent || !wordText.trim()}
              >
                {submitting ? t('modal.submitting') : t('modal.submit')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
