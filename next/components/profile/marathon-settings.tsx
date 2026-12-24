'use client';

import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { getCurrentEvent, updateEventMe, type Goal, type MarathonEvent } from '@/lib/api/events';
import { DISTRICT_CODES } from '@/lib/marathon/districts';

interface MarathonSettingsProps {
  syncKey?: number;
  onEmailPreferenceChange?: () => void;
}

export function MarathonSettings({
  syncKey = 0,
  onEmailPreferenceChange,
}: MarathonSettingsProps): ReactElement | null {
  const t = useTranslations('account.marathon');
  const tj = useTranslations('marathon.join');
  const td = useTranslations('marathon.districts');

  const [event, setEvent] = useState<MarathonEvent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [goal, setGoal] = useState<Goal>('daily');
  const [district, setDistrict] = useState('');
  const [productNews, setProductNews] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let alive = true;
    getCurrentEvent()
      .then((ev) => {
        if (!alive) return;
        setEvent(ev);
        if (ev?.me?.joined) {
          setGoal(ev.me.goal ?? 'daily');
          setDistrict(ev.me.district ?? '');
          setProductNews(ev.me.email_product_news);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [syncKey]);

  if (!loaded || !event) return null;

  if (!event.me?.joined) {
    return (
      <section
        className="card"
        style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
        data-testid="marathon-settings"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{t('title')}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              {t('notJoined')}
            </p>
          </div>
          <Link href="/marathon" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            {t('open')}
          </Link>
        </div>
      </section>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setSaveError(false);
    try {
      const prevNews = event.me?.email_product_news;
      const updated = await updateEventMe(event.slug, {
        goal,
        district: district || null,
        product_news: productNews,
      });
      setEvent({ ...event, me: updated });
      setGoal(updated.goal ?? 'daily');
      setDistrict(updated.district ?? '');
      setProductNews(updated.email_product_news);
      setSaved(true);
      if (prevNews !== updated.email_product_news) {
        onEmailPreferenceChange?.();
      }
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="card"
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}
      data-testid="marathon-settings"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{t('title')}</h2>
        <Link href="/marathon" className="btn btn-ghost" style={{ textDecoration: 'none' }}>
          {t('open')}
        </Link>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <fieldset style={{ display: 'flex', flexDirection: 'column', gap: 6, border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, marginBottom: 6, padding: 0 }}>{tj('goal')}</legend>
          {(['daily', 'final'] as const).map((g) => (
            <label key={g} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="radio"
                name="profile-marathon-goal"
                checked={goal === g}
                disabled={busy}
                onChange={() => {
                  setGoal(g);
                  setSaved(false);
                }}
              />
              {g === 'daily' ? tj('goalDaily') : tj('goalFinal')}
            </label>
          ))}
        </fieldset>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="profile-marathon-district" style={{ fontWeight: 600 }}>
            {t('district')}
          </label>
          <select
            id="profile-marathon-district"
            value={district}
            disabled={busy}
            onChange={(e) => {
              setDistrict(e.target.value);
              setSaved(false);
            }}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid var(--border-strong)',
              background: 'var(--surface)',
              color: 'var(--text)',
              maxWidth: 360,
            }}
          >
            <option value="">{tj('districtNone')}</option>
            {DISTRICT_CODES.map((code) => (
              <option key={code} value={code}>
                {td(code)}
              </option>
            ))}
          </select>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{tj('districtHint')}</span>
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: busy ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={productNews}
            disabled={busy}
            onChange={(e) => {
              setProductNews(e.target.checked);
              setSaved(false);
            }}
            style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0, accentColor: 'var(--primary)' }}
          />
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontWeight: 600 }}>{t('reminders')}</span>
            <span style={{ display: 'block', fontSize: 13, color: 'var(--text-muted)' }}>
              {t('remindersHint')}
            </span>
          </span>
        </label>

        {saveError && (
          <div role="alert" style={{ fontSize: 13, color: 'var(--tertiary-700)', fontWeight: 500 }}>
            {t('saveFailed')}
          </div>
        )}

        {saved && (
          <div role="status" style={{ fontSize: 13, color: 'var(--accent-green-700, var(--text-muted))', fontWeight: 600 }}>
            {t('saved')}
          </div>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? t('saving') : t('save')}
          </button>
        </div>
      </form>
    </section>
  );
}
