'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useAudioRecorder } from '@/components/audio/use-audio-recorder';
import { useCurrentUser } from '@/lib/use-current-user';
import { formatDuration, mimeExtension } from '@/lib/studio/audio';
import {
  deleteFamilyRecording,
  getFamilyPrompts,
  getFamilyRecordings,
  localizedPromptHint,
  localizedPromptTitle,
  updateFamilyRecording,
  uploadFamilyRecording,
  type FamilyPrompt,
  type FamilyRecording,
} from '@/lib/api/family';
import { PrivateAudioPlayer } from './private-audio-player';

const MAX_FAMILY_AUDIO_BYTES = 5 * 1024 * 1024;
const SPEAKER_PRESET_KEYS = ['grandma', 'grandpa', 'mom', 'dad', 'aunt', 'uncle'] as const;

export function FamilyVoicePage(): ReactElement {
  const t = useTranslations('familyVoice');
  const locale = useLocale();
  const { signedIn, ready: authReady } = useCurrentUser();

  const [prompts, setPrompts] = useState<FamilyPrompt[]>([]);
  const [weeklyPrompt, setWeeklyPrompt] = useState<FamilyPrompt | null>(null);
  const [districts, setDistricts] = useState<Record<string, string>>({});
  const [promptsLoading, setPromptsLoading] = useState(true);

  const [selectedPromptId, setSelectedPromptId] = useState<number | 'custom' | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [speakerLabel, setSpeakerLabel] = useState('');
  const [district, setDistrict] = useState('');
  const [speakerConsent, setSpeakerConsent] = useState(false);
  const [publicConsent, setPublicConsent] = useState(false);

  const [recordings, setRecordings] = useState<FamilyRecording[]>([]);
  const [recordingsLoading, setRecordingsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyUuid, setBusyUuid] = useState<string | null>(null);

  const [previewPlaying, setPreviewPlaying] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rec = useAudioRecorder({ maxBytes: MAX_FAMILY_AUDIO_BYTES });

  useEffect(() => {
    let cancelled = false;
    setPromptsLoading(true);
    getFamilyPrompts()
      .then((res) => {
        if (cancelled) return;
        setPrompts(res.prompts);
        setWeeklyPrompt(res.current_week_prompt);
        setDistricts(res.districts ?? {});
        if (res.current_week_prompt) {
          setSelectedPromptId(res.current_week_prompt.id);
        } else if (res.prompts[0]) {
          setSelectedPromptId(res.prompts[0].id);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setPromptsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRecordings = useCallback(() => {
    if (!signedIn) return;
    setRecordingsLoading(true);
    getFamilyRecordings()
      .then(setRecordings)
      .catch(() => undefined)
      .finally(() => setRecordingsLoading(false));
  }, [signedIn]);

  useEffect(() => {
    if (authReady && signedIn) {
      loadRecordings();
    }
  }, [authReady, signedIn, loadRecordings]);

  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause();
      previewAudioRef.current = null;
    };
  }, []);

  const activePrompt = useMemo(() => {
    if (selectedPromptId === 'custom' || selectedPromptId === null) return null;
    return prompts.find((p) => p.id === selectedPromptId) ?? null;
  }, [prompts, selectedPromptId]);

  const speakerPresets = useMemo(
    () => SPEAKER_PRESET_KEYS.map((k) => t(`speakers.${k}`)),
    [t],
  );

  const stopPreview = useCallback(() => {
    previewAudioRef.current?.pause();
    previewAudioRef.current = null;
    setPreviewPlaying(false);
  }, []);

  const togglePreview = useCallback(() => {
    if (!rec.clip) return;
    if (previewAudioRef.current) {
      stopPreview();
      return;
    }
    const audio = new Audio(rec.clip.url);
    audio.onended = () => {
      previewAudioRef.current = null;
      setPreviewPlaying(false);
    };
    previewAudioRef.current = audio;
    setPreviewPlaying(true);
    void audio.play().catch(() => {
      previewAudioRef.current = null;
      setPreviewPlaying(false);
    });
  }, [rec.clip, stopPreview]);

  const handleToggleRecord = useCallback(() => {
    stopPreview();
    setSaveSuccess(false);
    setFormError(null);
    if (rec.phase === 'recording') {
      rec.stop();
    } else {
      rec.discard();
      void rec.start();
    }
  }, [rec, stopPreview]);

  const handleSave = useCallback(async () => {
    if (!rec.clip || saving) return;
    if (!speakerLabel.trim()) {
      setFormError(t('errors.speakerRequired'));
      return;
    }
    if (!speakerConsent) {
      setFormError(t('errors.consentRequired'));
      return;
    }
    stopPreview();
    setSaving(true);
    setFormError(null);
    setSaveSuccess(false);
    try {
      const saved = await uploadFamilyRecording({
        file: rec.clip.blob,
        filename: `family-voice.${mimeExtension(rec.clip.mime)}`,
        speakerLabel: speakerLabel.trim(),
        speakerConsent: true,
        publicConsent,
        promptId: selectedPromptId === 'custom' ? null : selectedPromptId,
        customPrompt: selectedPromptId === 'custom' ? customPrompt.trim() || null : null,
        district: district || null,
        durationMs: rec.clip.durationMs || undefined,
      });
      setRecordings((prev) => [saved, ...prev]);
      rec.discard();
      setSpeakerConsent(false);
      setPublicConsent(false);
      setSaveSuccess(true);
    } catch {
      setFormError(t('errors.uploadFailed'));
    } finally {
      setSaving(false);
    }
  }, [
    customPrompt,
    district,
    publicConsent,
    rec,
    saving,
    selectedPromptId,
    speakerConsent,
    speakerLabel,
    stopPreview,
    t,
  ]);

  const handleTogglePublic = useCallback(
    async (item: FamilyRecording) => {
      setBusyUuid(item.uuid);
      setFormError(null);
      try {
        const updated = await updateFamilyRecording(item.uuid, {
          public_consent: !item.public_consent,
        });
        setRecordings((prev) => prev.map((r) => (r.uuid === item.uuid ? updated : r)));
      } catch {
        setFormError(t('errors.uploadFailed'));
      } finally {
        setBusyUuid(null);
      }
    },
    [t],
  );

  const handleDelete = useCallback(
    async (item: FamilyRecording) => {
      if (!window.confirm(t('archive.confirmDelete'))) return;
      setBusyUuid(item.uuid);
      setFormError(null);
      try {
        await deleteFamilyRecording(item.uuid);
        setRecordings((prev) => prev.filter((r) => r.uuid !== item.uuid));
      } catch {
        setFormError(t('errors.uploadFailed'));
      } finally {
        setBusyUuid(null);
      }
    },
    [t],
  );

  const canSave = Boolean(rec.clip && speakerLabel.trim() && speakerConsent && !saving);

  return (
    <div
      className="container fade-up"
      style={{
        paddingTop: 28,
        paddingBottom: 64,
        maxWidth: 820,
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      {/* Warm Hero */}
      <section
        className="card"
        style={{
          padding: '28px 24px',
          background: 'linear-gradient(135deg, rgba(241, 183, 66, 0.16), rgba(255, 248, 232, 0.7))',
          border: '1.5px solid rgba(241, 183, 66, 0.45)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className="chip"
            style={{
              background: 'rgba(241, 183, 66, 0.25)',
              color: 'var(--text)',
              fontWeight: 700,
              fontSize: 13,
            }}
          >
            <Icon name="heart" size={14} /> {t('badge')}
          </span>
          <span className="chip" style={{ fontSize: 12 }}>
            <Icon name="lock" size={13} /> {t('privateBadge')}
          </span>
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(28px, 5vw, 38px)',
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
          }}
        >
          {t('title')}
        </h1>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: 'var(--text-muted)' }}>
          {t('subtitle')}
        </p>

        {weeklyPrompt && (
          <div
            style={{
              marginTop: 8,
              padding: 18,
              borderRadius: 14,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--primary)',
              }}
            >
              {t('weeklyLabel')}
            </span>
            <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.35 }}>
              {localizedPromptTitle(weeklyPrompt, locale)}
            </div>
            {localizedPromptHint(weeklyPrompt, locale) && (
              <div style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {localizedPromptHint(weeklyPrompt, locale)}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Starter prompts carousel/list */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{t('pickPromptTitle')}</div>
        {promptsLoading ? (
          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>{t('loading')}</div>
        ) : (
          <div
            style={{
              display: 'flex',
              gap: 10,
              overflowX: 'auto',
              paddingBottom: 6,
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {prompts.map((p) => {
              const active = selectedPromptId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPromptId(p.id)}
                  style={{
                    minWidth: 230,
                    maxWidth: 270,
                    minHeight: 72,
                    padding: '12px 14px',
                    borderRadius: 14,
                    border: active ? '2px solid var(--primary)' : '1.5px solid var(--border)',
                    background: active ? 'var(--primary-50)' : 'var(--surface)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                    {weeklyPrompt?.id === p.id ? t('weeklyLabel') : `#${p.week_order}`}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.35, color: 'var(--text)' }}>
                    {localizedPromptTitle(p, locale)}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedPromptId('custom')}
              style={{
                minWidth: 190,
                minHeight: 72,
                padding: '12px 14px',
                borderRadius: 14,
                border:
                  selectedPromptId === 'custom'
                    ? '2px solid var(--primary)'
                    : '1.5px dashed var(--border-strong)',
                background: selectedPromptId === 'custom' ? 'var(--primary-50)' : 'var(--surface)',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 4,
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
                + {t('customPromptButton')}
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {t('customPromptHint')}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Guest CTA OR 3-Step Recording Card */}
      {authReady && !signedIn ? (
        <section
          className="card"
          style={{
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 14,
          }}
          data-testid="family-guest-cta"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Icon name="lock" size={22} />
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{t('guest.title')}</h2>
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--text-muted)' }}>
            {t('guest.description')}
          </p>
          <Link
            href="/signin"
            className="btn btn-primary"
            style={{
              minHeight: 52,
              padding: '12px 24px',
              fontSize: 16,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            {t('guest.cta')}
          </Link>
        </section>
      ) : (
        <>
          <section
            className="card"
            style={{
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 22,
            }}
            data-testid="family-recorder-card"
          >
            {selectedPromptId === 'custom' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  htmlFor="family-custom-prompt"
                  style={{ fontSize: 15, fontWeight: 700 }}
                >
                  {t('customPromptLabel')}
                </label>
                <input
                  id="family-custom-prompt"
                  type="text"
                  maxLength={200}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder={t('customPromptPlaceholder')}
                  style={{
                    minHeight: 48,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface)',
                    fontSize: 15,
                  }}
                />
              </div>
            ) : (
              activePrompt && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'var(--bg-subtle, rgba(0,0,0,0.03))',
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                >
                  {localizedPromptTitle(activePrompt, locale)}
                </div>
              )
            )}

            {/* Step 1: Who is speaking? */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                1. {t('step1.title')}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {t('step1.noRealNames')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {speakerPresets.map((preset) => {
                  const selected = speakerLabel === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      className={selected ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{ minHeight: 48, padding: '10px 16px', fontSize: 15 }}
                      onClick={() => {
                        setSpeakerLabel(preset);
                        setFormError(null);
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <input
                  type="text"
                  maxLength={60}
                  value={speakerLabel}
                  onChange={(e) => {
                    setSpeakerLabel(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={t('step1.customPlaceholder')}
                  aria-label={t('step1.title')}
                  style={{
                    minHeight: 48,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface)',
                    fontSize: 15,
                  }}
                />
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  aria-label={t('step1.districtLabel')}
                  style={{
                    minHeight: 48,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1.5px solid var(--border-strong)',
                    background: 'var(--surface)',
                    fontSize: 15,
                  }}
                >
                  <option value="">{t('step1.districtOptional')}</option>
                  {Object.entries(districts).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 2: Consent */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                2. {t('step2.title')}
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 14,
                  minHeight: 56,
                  borderRadius: 14,
                  border: speakerConsent
                    ? '2px solid var(--primary)'
                    : '1.5px solid var(--border-strong)',
                  background: speakerConsent ? 'var(--primary-50)' : 'var(--surface)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={speakerConsent}
                  onChange={(e) => {
                    setSpeakerConsent(e.target.checked);
                    setFormError(null);
                  }}
                  style={{ width: 22, height: 22, marginTop: 2, flexShrink: 0 }}
                  data-testid="family-speaker-consent"
                />
                <span style={{ fontSize: 15, lineHeight: 1.45, fontWeight: 600 }}>
                  {t('step2.requiredConsent')}
                </span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 12,
                  minHeight: 48,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={publicConsent}
                  onChange={(e) => setPublicConsent(e.target.checked)}
                  style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }}
                  data-testid="family-public-consent"
                />
                <span style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--text-muted)' }}>
                  {t('step2.optionalPublic')}
                </span>
              </label>
            </div>

            {/* Step 3: Big warm record button */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                3. {t('step3.title')}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{
                    minHeight: 58,
                    padding: '14px 26px',
                    fontSize: 17,
                    fontWeight: 700,
                    borderRadius: 16,
                    background:
                      rec.phase === 'recording' ? '#c93b2b' : undefined,
                  }}
                  disabled={rec.phase === 'requesting' || saving}
                  onClick={handleToggleRecord}
                  data-testid="family-record-btn"
                >
                  <Icon name="mic" size={20} />
                  {rec.phase === 'recording'
                    ? t('step3.stopButton')
                    : rec.clip
                      ? t('step3.rerecordButton')
                      : t('step3.recordButton')}
                </button>

                {rec.phase === 'recording' && (
                  <div
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 12, fontSize: 16, fontWeight: 700 }}
                    aria-live="polite"
                  >
                    <span>{formatDuration(rec.elapsedMs)}</span>
                    <span
                      style={{
                        width: 110,
                        height: 10,
                        background: 'var(--border)',
                        borderRadius: 6,
                        overflow: 'hidden',
                      }}
                    >
                      <span
                        style={{
                          display: 'block',
                          height: '100%',
                          width: `${Math.round(rec.level * 100)}%`,
                          background: '#c93b2b',
                          transition: 'width 0.08s',
                        }}
                      />
                    </span>
                  </div>
                )}

                {!rec.clip && rec.phase !== 'recording' && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) rec.loadFile(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: 52, padding: '12px 18px', fontSize: 15 }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t('step3.uploadFile')}
                    </button>
                  </>
                )}
              </div>

              {rec.clip && rec.phase !== 'recording' && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: '1.5px solid var(--border)',
                    background: 'var(--bg-subtle, rgba(0,0,0,0.02))',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: 48, padding: '10px 18px', fontSize: 15 }}
                    onClick={togglePreview}
                  >
                    <Icon name={previewPlaying ? 'volume' : 'play'} size={18} />
                    {previewPlaying ? t('step3.pausePreview') : t('step3.playPreview')}
                  </button>
                  <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>
                    {formatDuration(rec.clip.durationMs)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{
                      minHeight: 52,
                      padding: '12px 22px',
                      fontSize: 16,
                      fontWeight: 700,
                      marginLeft: 'auto',
                    }}
                    disabled={!canSave}
                    onClick={() => void handleSave()}
                    data-testid="family-save-btn"
                  >
                    <Icon name="check" size={18} />
                    {saving ? t('step3.saving') : t('step3.saveButton')}
                  </button>
                </div>
              )}

              {rec.error && (
                <div role="alert" style={{ fontSize: 14, color: 'var(--tertiary-700)', fontWeight: 600 }}>
                  {t(`errors.${rec.error}`)}
                </div>
              )}

              {formError && (
                <div role="alert" style={{ fontSize: 14, color: 'var(--tertiary-700)', fontWeight: 600 }}>
                  {formError}
                </div>
              )}

              {saveSuccess && (
                <div
                  role="status"
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    background: 'rgba(34, 139, 87, 0.12)',
                    border: '1px solid rgba(34, 139, 87, 0.35)',
                    fontSize: 15,
                    fontWeight: 600,
                    lineHeight: 1.45,
                  }}
                >
                  {t('savedBanner')}
                </div>
              )}
            </div>
          </section>

          {/* My Keepsake Archive */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
              {t('archive.title')}
            </h2>

            {recordingsLoading ? (
              <div style={{ fontSize: 15, color: 'var(--text-muted)' }}>{t('loading')}</div>
            ) : recordings.length === 0 ? (
              <div className="card" style={{ padding: 24, color: 'var(--text-muted)', fontSize: 15 }}>
                {t('archive.empty')}
              </div>
            ) : (
              recordings.map((item) => {
                const promptText = item.prompt
                  ? localizedPromptTitle(item.prompt, locale)
                  : item.custom_prompt;
                const busy = busyUuid === item.uuid;

                return (
                  <article
                    key={item.uuid}
                    className="card"
                    style={{
                      padding: 20,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14,
                    }}
                    data-testid="family-keepsake-card"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="chip" style={{ fontWeight: 700, fontSize: 14 }}>
                        {item.speaker_label}
                      </span>
                      {item.district_label && (
                        <span className="chip" style={{ fontSize: 13 }}>
                          {item.district_label}
                        </span>
                      )}
                      <span
                        className={item.status === 'reviewed' ? 'chip chip-green' : 'chip'}
                        style={{ fontSize: 13, marginLeft: 'auto' }}
                      >
                        {t(`status.${item.status}`)}
                      </span>
                    </div>

                    {promptText && (
                      <div style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.4 }}>
                        {promptText}
                      </div>
                    )}

                    <PrivateAudioPlayer
                      audioPath={item.audio_path}
                      durationMs={item.duration_ms}
                      playLabel={t('archive.play')}
                      pauseLabel={t('archive.pause')}
                      loadingLabel={t('archive.loadingAudio')}
                      errorLabel={t('archive.audioError')}
                    />

                    {(item.dialect_tag || item.transcript_bur || item.transcript_ru || item.expert_note) && (
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          background: 'rgba(241, 183, 66, 0.14)',
                          border: '1px solid rgba(241, 183, 66, 0.4)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>
                          {t('archive.expertReplyTitle')}
                        </div>
                        {item.dialect_tag && (
                          <div style={{ fontSize: 14 }}>
                            <strong>{t('archive.dialectLabel')}:</strong> {item.dialect_tag}
                          </div>
                        )}
                        {item.transcript_bur && (
                          <div style={{ fontSize: 15, fontWeight: 600 }}>
                            {item.transcript_bur}
                          </div>
                        )}
                        {item.transcript_ru && (
                          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                            {item.transcript_ru}
                          </div>
                        )}
                        {item.expert_note && (
                          <div style={{ fontSize: 15, lineHeight: 1.5 }}>
                            {item.expert_note}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        paddingTop: 8,
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 10,
                          minHeight: 44,
                          fontSize: 14,
                          cursor: busy ? 'wait' : 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={item.public_consent}
                          disabled={busy}
                          onChange={() => void handleTogglePublic(item)}
                          style={{ width: 18, height: 18 }}
                        />
                        <span>{t('archive.publicConsentToggle')}</span>
                      </label>

                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{
                          minHeight: 44,
                          padding: '8px 14px',
                          fontSize: 14,
                          color: 'var(--tertiary-700)',
                        }}
                        disabled={busy}
                        onClick={() => void handleDelete(item)}
                      >
                        <Icon name="trash" size={16} />
                        {t('archive.delete')}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </>
      )}
    </div>
  );
}
