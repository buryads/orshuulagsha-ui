'use client';

import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { PrivateAudioPlayer } from '@/components/family/private-audio-player';
import {
  getStudioFamilyRecordings,
  localizedPromptTitle,
  reviewStudioFamilyRecording,
  type FamilyRecording,
  type FamilyRecordingStatus,
} from '@/lib/api/family';
import { StudioGate } from './studio-gate';

const DIALECT_PRESETS = [
  'Хоринский говор',
  'Агинский говор',
  'Селенгинский (цонгольский / сартульский)',
  'Тункинский говор',
  'Баргузинский говор',
  'Эхирит-булагатский (Усть-Ордынский)',
  'Закаменский говор',
  'Окинский говор',
];

type FilterTab = FamilyRecordingStatus | 'all';

interface DraftFields {
  dialect_tag: string;
  transcript_bur: string;
  transcript_ru: string;
  expert_note: string;
}

function StudioFamilyQueueInner(): ReactElement {
  const t = useTranslations('studioFamily');
  const tf = useTranslations('familyVoice');
  const locale = useLocale();

  const [filter, setFilter] = useState<FilterTab>('pending');
  const [items, setItems] = useState<FamilyRecording[]>([]);
  const [counts, setCounts] = useState({ pending: 0, reviewed: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, DraftFields>>({});
  const [savingUuid, setSavingUuid] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback((status: FilterTab) => {
    setLoading(true);
    getStudioFamilyRecordings(status)
      .then((res) => {
        setItems(res.data);
        setCounts(res.meta.counts);
        setDrafts((prev) => {
          const next = { ...prev };
          for (const r of res.data) {
            if (!next[r.uuid]) {
              next[r.uuid] = {
                dialect_tag: r.dialect_tag ?? '',
                transcript_bur: r.transcript_bur ?? '',
                transcript_ru: r.transcript_ru ?? '',
                expert_note: r.expert_note ?? '',
              };
            }
          }
          return next;
        });
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  const updateDraft = (uuid: string, patch: Partial<DraftFields>) => {
    setDrafts((prev) => ({
      ...prev,
      [uuid]: {
        dialect_tag: prev[uuid]?.dialect_tag ?? '',
        transcript_bur: prev[uuid]?.transcript_bur ?? '',
        transcript_ru: prev[uuid]?.transcript_ru ?? '',
        expert_note: prev[uuid]?.expert_note ?? '',
        ...patch,
      },
    }));
  };

  const submitReview = async (uuid: string, status: FamilyRecordingStatus) => {
    const d = drafts[uuid] ?? {
      dialect_tag: '',
      transcript_bur: '',
      transcript_ru: '',
      expert_note: '',
    };
    setSavingUuid(uuid);
    setNotice(null);
    try {
      await reviewStudioFamilyRecording(uuid, {
        dialect_tag: d.dialect_tag.trim() || null,
        transcript_bur: d.transcript_bur.trim() || null,
        transcript_ru: d.transcript_ru.trim() || null,
        expert_note: d.expert_note.trim() || null,
        status,
      });
      setNotice(t('savedNotice'));
      load(filter);
    } finally {
      setSavingUuid(null);
    }
  };

  const tabs: { key: FilterTab; label: string; count?: number }[] = [
    { key: 'pending', label: t('tabs.pending'), count: counts.pending },
    { key: 'reviewed', label: t('tabs.reviewed'), count: counts.reviewed },
    { key: 'archived', label: t('tabs.archived'), count: counts.archived },
    { key: 'all', label: t('tabs.all') },
  ];

  return (
    <div
      className="container fade-up"
      style={{
        paddingTop: 24,
        paddingBottom: 56,
        maxWidth: 920,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Link href="/studio" className="btn btn-ghost" style={{ textDecoration: 'none', fontSize: 14 }}>
          <Icon name="arrow-left" size={16} /> {t('backToStudio')}
        </Link>
        <Link href="/studio/flow" className="btn btn-ghost" style={{ textDecoration: 'none', fontSize: 14 }}>
          {t('toFlow')}
        </Link>
      </div>

      <div>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 4vw, 32px)', fontWeight: 800 }}>
          {t('title')}
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>
          {t('subtitle')}
        </p>
      </div>

      <div role="tablist" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ minHeight: 44, padding: '8px 16px', fontSize: 14 }}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
              {tab.count !== undefined ? ` · ${tab.count}` : ''}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(34, 139, 87, 0.12)',
            border: '1px solid rgba(34, 139, 87, 0.35)',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: 15, color: 'var(--text-muted)' }}>{t('loading')}</div>
      ) : items.length === 0 ? (
        <div className="card" style={{ padding: 24, fontSize: 15, color: 'var(--text-muted)' }}>
          {t('empty')}
        </div>
      ) : (
        items.map((item) => {
          const draft = drafts[item.uuid] ?? {
            dialect_tag: item.dialect_tag ?? '',
            transcript_bur: item.transcript_bur ?? '',
            transcript_ru: item.transcript_ru ?? '',
            expert_note: item.expert_note ?? '',
          };
          const saving = savingUuid === item.uuid;
          const promptText = item.prompt
            ? localizedPromptTitle(item.prompt, locale)
            : item.custom_prompt;

          return (
            <article
              key={item.uuid}
              className="card"
              style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
              data-testid="studio-family-card"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="chip" style={{ fontWeight: 700 }}>{item.speaker_label}</span>
                {item.district_label && <span className="chip">{item.district_label}</span>}
                <span className={item.public_consent ? 'chip chip-green' : 'chip'}>
                  <Icon name="lock" size={12} />{' '}
                  {item.public_consent ? t('consentPublicAllowed') : t('consentPrivateOnly')}
                </span>
                <span className="chip" style={{ marginLeft: 'auto' }}>
                  {tf(`status.${item.status}`)}
                </span>
              </div>

              {promptText && (
                <div style={{ fontSize: 16, fontWeight: 600 }}>{promptText}</div>
              )}

              <PrivateAudioPlayer
                audioPath={item.audio_path}
                durationMs={item.duration_ms}
                playLabel={tf('archive.play')}
                pauseLabel={tf('archive.pause')}
                loadingLabel={tf('archive.loadingAudio')}
                errorLabel={tf('archive.audioError')}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>{t('fields.dialect')}</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {DIALECT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={draft.dialect_tag === preset ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => updateDraft(item.uuid, { dialect_tag: preset })}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.dialect_tag}
                  onChange={(e) => updateDraft(item.uuid, { dialect_tag: e.target.value })}
                  placeholder={t('fields.dialectPlaceholder')}
                  style={fieldStyle}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 13, fontWeight: 700 }}>{t('fields.transcriptBur')}</label>
                  <textarea
                    rows={3}
                    value={draft.transcript_bur}
                    onChange={(e) => updateDraft(item.uuid, { transcript_bur: e.target.value })}
                    placeholder={t('fields.transcriptBurPlaceholder')}
                    style={textareaStyle}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 13, fontWeight: 700 }}>{t('fields.transcriptRu')}</label>
                  <textarea
                    rows={3}
                    value={draft.transcript_ru}
                    onChange={(e) => updateDraft(item.uuid, { transcript_ru: e.target.value })}
                    placeholder={t('fields.transcriptRuPlaceholder')}
                    style={textareaStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 700 }}>{t('fields.expertNote')}</label>
                <textarea
                  rows={2}
                  value={draft.expert_note}
                  onChange={(e) => updateDraft(item.uuid, { expert_note: e.target.value })}
                  placeholder={t('fields.expertNotePlaceholder')}
                  style={textareaStyle}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ minHeight: 48, padding: '10px 20px', fontSize: 15, fontWeight: 700 }}
                  disabled={saving}
                  onClick={() => void submitReview(item.uuid, 'reviewed')}
                >
                  <Icon name="check" size={16} />
                  {saving ? t('saving') : t('markReviewed')}
                </button>
                {item.status !== 'archived' && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ minHeight: 48, padding: '10px 16px', fontSize: 14 }}
                    disabled={saving}
                    onClick={() => void submitReview(item.uuid, 'archived')}
                  >
                    {t('archiveAction')}
                  </button>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

const fieldStyle: React.CSSProperties = {
  minHeight: 44,
  padding: '8px 12px',
  borderRadius: 10,
  border: '1.5px solid var(--border-strong)',
  background: 'var(--surface)',
  fontSize: 14,
};

const textareaStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 10,
  border: '1.5px solid var(--border-strong)',
  background: 'var(--surface)',
  fontSize: 14,
  fontFamily: 'inherit',
  resize: 'vertical',
};

export function StudioFamilyPage(): ReactElement {
  return <StudioGate>{() => <StudioFamilyQueueInner />}</StudioGate>;
}
