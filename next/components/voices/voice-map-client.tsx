'use client';

import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { BuryatiaMapSvg } from './buryatia-map-svg';
import { ContributeVoiceModal } from './contribute-voice-modal';
import {
  buildDistrictShareUrl,
  dialectGroupLabel,
  filterDistrictsByDialect,
  getVoiceDistrict,
  getVoiceMap,
  type DialectGroupSlug,
  type DistrictDetail,
  type VoiceMapData,
} from '@/lib/api/voices';
import { getSiteUrl } from '@/lib/site-url';

export interface VoiceMapClientProps {
  initialData: VoiceMapData | null;
  initialDistrict?: string;
}

export function VoiceMapClient({
  initialData,
  initialDistrict,
}: VoiceMapClientProps): ReactElement {
  const t = useTranslations('voices');
  const locale = useLocale();

  const [mapData, setMapData] = useState<VoiceMapData | null>(initialData);
  const [loadingMap, setLoadingMap] = useState(!initialData);
  const [activeDialect, setActiveDialect] = useState<DialectGroupSlug | 'all'>('all');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialDistrict ?? null);
  const [districtDetail, setDistrictDetail] = useState<DistrictDetail | null>(null);
  const [loadingDistrict, setLoadingDistrict] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    setLoadingMap(true);
    getVoiceMap()
      .then((data) => {
        if (!cancelled) setMapData(data);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingMap(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialData]);

  const districts = useMemo(() => mapData?.districts ?? [], [mapData]);
  const dialectGroups = useMemo(() => mapData?.dialect_groups ?? [], [mapData]);
  const dialectMetaBySlug = useMemo(
    () => new Map(dialectGroups.map((g) => [g.slug, g])),
    [dialectGroups],
  );

  // Pick initial district from URL query (?district=...) or fall back to first active district
  useEffect(() => {
    if (!districts.length) return;
    if (typeof window !== 'undefined') {
      const fromUrl = new URLSearchParams(window.location.search).get('district');
      if (fromUrl && districts.some((d) => d.slug === fromUrl)) {
        if (selectedSlug !== fromUrl) setSelectedSlug(fromUrl);
        return;
      }
    }
    if (selectedSlug && districts.some((d) => d.slug === selectedSlug)) return;
    const withRecordings = districts.find((d) => d.recordings_count > 0);
    setSelectedSlug(withRecordings?.slug ?? 'ulan-ude');
  }, [districts, selectedSlug]);

  const selectDistrict = useCallback(
    (slug: string) => {
      setSelectedSlug(slug);
      setCopiedShare(false);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('district', slug);
        window.history.replaceState({}, '', url.toString());
      }
    },
    [],
  );

  useEffect(() => {
    if (!selectedSlug) return;
    let cancelled = false;
    setLoadingDistrict(true);
    getVoiceDistrict(selectedSlug)
      .then((detail) => {
        if (!cancelled) setDistrictDetail(detail);
      })
      .catch(() => {
        if (!cancelled) setDistrictDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDistrict(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  const filteredDistricts = useMemo(
    () => filterDistrictsByDialect(districts, activeDialect),
    [districts, activeDialect],
  );

  const selectedSummary = useMemo(
    () => districts.find((d) => d.slug === selectedSlug) ?? null,
    [districts, selectedSlug],
  );

  const handleShareDistrict = async () => {
    if (!selectedSlug || typeof window === 'undefined') return;
    const url = buildDistrictShareUrl(getSiteUrl(), locale, selectedSlug);
    const title = selectedSummary
      ? t('shareTitle', { district: selectedSummary.name })
      : t('title');
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fall through to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  if (loadingMap) {
    return (
      <div className="container" style={{ paddingTop: 40, paddingBottom: 40 }}>
        <p style={{ color: 'var(--text-muted)' }}>{t('loading')}</p>
      </div>
    );
  }

  const dialectNameFor = (slug: DialectGroupSlug): string => {
    const meta = dialectMetaBySlug.get(slug);
    return meta ? dialectGroupLabel(meta, locale) : slug;
  };

  return (
    <div
      className="container fade-up"
      style={{
        paddingTop: 32,
        paddingBottom: 48,
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      {/* Hero header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ maxWidth: 680 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(28px, 4vw, 40px)',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            {t('title')}
          </h1>
          <p style={{ margin: '10px 0 0', fontSize: 16, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t('subtitle')}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
          data-testid="open-contribute-modal"
        >
          <Icon name="mic" size={16} /> {t('addVoiceCta')}
        </button>
      </header>

      {/* Top stats + Speaker of the week */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 14,
        }}
      >
        <div
          className="card"
          style={{
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            {t('statsTitle')}
          </div>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>{mapData?.totals.recordings ?? 0}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('statsRecordings')}</div>
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>{mapData?.totals.consented_speakers ?? 0}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('statsSpeakers')}</div>
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800 }}>{mapData?.totals.active_districts ?? 0}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('statsDistricts')}</div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            {t('neutralToneNote')}
          </p>
        </div>

        <div
          className="card"
          style={{
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 8,
          }}
          data-testid="speaker-of-the-week"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            <Icon name="trophy" size={15} />
            <span>{t('speakerOfWeekTitle')}</span>
          </div>
          {mapData?.speaker_of_the_week ? (
            <>
              <div style={{ fontSize: 20, fontWeight: 800 }}>
                {mapData.speaker_of_the_week.display_name}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {mapData.speaker_of_the_week.district_name
                  ? t('speakerOfWeekDistrict', {
                      district: mapData.speaker_of_the_week.district_name,
                      points: mapData.speaker_of_the_week.weekly_points,
                    })
                  : t('speakerOfWeekPoints', {
                      points: mapData.speaker_of_the_week.weekly_points,
                    })}
              </div>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
              {t('speakerOfWeekEmpty')}
            </p>
          )}
        </div>
      </section>

      {/* Dialect group filter pills */}
      <nav aria-label={t('dialectFilterLabel')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveDialect('all')}
          style={{
            padding: '7px 14px',
            borderRadius: 999,
            border: activeDialect === 'all' ? '1px solid var(--primary)' : '1px solid var(--border)',
            background: activeDialect === 'all' ? 'var(--primary)' : 'var(--surface-2)',
            color: activeDialect === 'all' ? '#fff' : 'var(--text)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {t('allDialects')}
        </button>
        {dialectGroups.map((group) => {
          const active = activeDialect === group.slug;
          return (
            <button
              key={group.slug}
              type="button"
              onClick={() => setActiveDialect(group.slug)}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                background: active ? 'var(--primary)' : 'var(--surface-2)',
                color: active ? '#fff' : 'var(--text)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {dialectGroupLabel(group, locale)}
            </button>
          );
        })}
      </nav>

      {/* Main two-column layout: Interactive Map + Selected District Drawer */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <BuryatiaMapSvg
            districts={districts}
            selectedSlug={selectedSlug}
            activeDialect={activeDialect}
            onSelect={selectDistrict}
            baikalLabel={t('baikal')}
            outsideLabel={t('outsideShort')}
          />

          {/* Compact district chips for easy mobile/keyboard selection */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {filteredDistricts.map((d) => {
              const active = d.slug === selectedSlug;
              return (
                <button
                  key={d.slug}
                  type="button"
                  onClick={() => selectDistrict(d.slug)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                    background: active ? 'var(--primary)' : 'var(--surface-2)',
                    color: active ? '#fff' : 'var(--text)',
                    fontSize: 12,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {d.name}
                  {d.recordings_count > 0 ? ` (${d.recordings_count})` : ''}
                </button>
              );
            })}
          </div>

          {mapData && mapData.other_districts.speakers_count > 0 && (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              {t('otherDistrictsNote', {
                threshold: mapData.privacy_threshold,
                districts: mapData.other_districts.districts_count,
                speakers: mapData.other_districts.speakers_count,
              })}
            </p>
          )}
        </div>

        {/* Selected District Drawer / Card */}
        <aside
          className="card"
          style={{
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
          data-testid="district-drawer"
        >
          {selectedSummary ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span
                  style={{
                    alignSelf: 'flex-start',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {dialectNameFor(selectedSummary.dialect_group)}
                </span>
                <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
                  {selectedSummary.name}
                </h2>
              </div>

              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 14 }}>
                <div>
                  <strong>{districtDetail?.recordings_count ?? selectedSummary.recordings_count}</strong>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>{t('recordingsLabel')}</span>
                </div>
                <div>
                  {selectedSummary.meets_speaker_threshold && selectedSummary.speakers_count !== null ? (
                    <>
                      <strong>{selectedSummary.speakers_count}</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>{t('speakersLabel')}</span>
                    </>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {t('privacyThresholdHint', { threshold: mapData?.privacy_threshold ?? 3 })}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setModalOpen(true)}
                >
                  <Icon name="mic" size={15} /> {t('addDistrictVoice')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void handleShareDistrict()}
                >
                  <Icon name={copiedShare ? 'check' : 'share'} size={15} />{' '}
                  {copiedShare ? t('shareCopied') : t('shareDistrict')}
                </button>
              </div>

              <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: 0 }} />

              {loadingDistrict ? (
                <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>{t('loadingDistrict')}</p>
              ) : districtDetail && districtDetail.clips.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{t('clipsTitle')}</h3>
                  {districtDetail.clips.map((clip) => (
                    <div
                      key={clip.uuid}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{clip.text}</div>
                      <audio controls preload="none" src={clip.audio_url} style={{ width: '100%' }} />
                      {clip.voice && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {t('voiceAttribution', { label: clip.voice.label })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'var(--surface-2)',
                    border: '1px dashed var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
                    {t('emptyDistrict')}
                  </p>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setModalOpen(true)}
                    >
                      <Icon name="mic" size={15} /> {t('beFirstVoice')}
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>{t('selectPrompt')}</p>
          )}
        </aside>
      </section>

      {/* Curated comparison words across districts */}
      {mapData && mapData.sample_words.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{t('compareTitle')}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
              {t('compareSubtitle')}
            </p>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {mapData.sample_words.map((word) => (
              <div
                key={word.text}
                className="card"
                style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <strong style={{ fontSize: 18 }}>{word.text}</strong>
                  {word.districts_count > 0 && (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {t('wordDistrictsCount', { count: word.districts_count })}
                    </span>
                  )}
                </div>
                {word.clips.map((clip) => (
                  <div
                    key={clip.uuid}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: 'var(--surface-2)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <audio controls preload="none" src={clip.audio_url} style={{ width: '100%' }} />
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {clip.voice
                        ? t('voiceAttribution', { label: clip.voice.label })
                        : clip.district_name ?? t('anonymousVoice')}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      <ContributeVoiceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        districts={districts}
        starterWords={mapData?.starter_words ?? []}
        initialDistrict={selectedSlug ?? 'ulan-ude'}
      />
    </div>
  );
}
