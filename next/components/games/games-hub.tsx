'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useCurrentUser } from '@/lib/use-current-user';
import { getGamesStats, type GamesStatsResponse } from '@/lib/api/games';

interface GameCardConfig {
  id: 'wordle' | 'alias' | 'bombparty' | 'scribble';
  nativeHref?: string;
  legacyHref: string;
  accent: string;
  accentSoft: string;
  icon: 'sparkles' | 'users' | 'zap' | 'edit';
}

const GAMES: readonly GameCardConfig[] = [
  {
    id: 'wordle',
    nativeHref: '/games/wordle',
    legacyHref: 'https://wordle.games.buryads.com/',
    accent: 'var(--accent-green)',
    accentSoft: 'var(--accent-green-soft)',
    icon: 'sparkles',
  },
  {
    id: 'alias',
    nativeHref: '/games/alias',
    legacyHref: 'https://alias.games.buryads.com/',
    accent: 'var(--primary)',
    accentSoft: 'var(--primary-50)',
    icon: 'users',
  },
  {
    id: 'bombparty',
    nativeHref: '/games/bombparty',
    legacyHref: 'https://bombparty.games.buryads.com/',
    accent: 'var(--tertiary)',
    accentSoft: 'var(--tertiary-soft)',
    icon: 'zap',
  },
  {
    id: 'scribble',
    legacyHref: 'https://scribble.games.buryads.com/',
    accent: 'var(--bronze)',
    accentSoft: 'var(--bronze-soft)',
    icon: 'edit',
  },
];

export function GamesHub() {
  const t = useTranslations('games');
  const { signedIn } = useCurrentUser();
  const [stats, setStats] = useState<GamesStatsResponse | null>(null);

  useEffect(() => {
    if (!signedIn) {
      setStats(null);
      return;
    }
    getGamesStats()
      .then(setStats)
      .catch(() => undefined);
  }, [signedIn]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div
        className="card"
        style={{
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          background:
            'linear-gradient(135deg, var(--surface) 0%, var(--primary-50) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 'var(--r-md)',
              background: 'var(--primary)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Icon name="trophy" size={22} />
          </div>
          <div>
            {signedIn && stats ? (
              <>
                <div style={{ fontWeight: 700, fontSize: 16 }}>
                  {t('banner.signedInTitle', {
                    xp: stats.stats.xp,
                    level: stats.stats.level,
                  })}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                  {t('banner.signedInSubtitle', {
                    played: stats.total_played,
                    gameXp: stats.total_xp,
                    streak: stats.stats.streak,
                  })}
                </div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 700, fontSize: 16 }}>
                  {t('banner.guestTitle')}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                  {t('banner.guestSubtitle')}
                </div>
              </>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {signedIn ? (
            <Link
              href="/learn/leaderboard"
              className="btn btn-secondary"
              style={{ textDecoration: 'none', padding: '9px 16px', fontSize: 13 }}
            >
              <Icon name="trophy" size={15} />
              <span>{t('banner.leaderboard')}</span>
            </Link>
          ) : (
            <Link
              href="/signin"
              className="btn btn-primary"
              style={{ textDecoration: 'none', padding: '9px 16px', fontSize: 13 }}
            >
              {t('banner.signInCta')}
            </Link>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 18,
        }}
      >
        {GAMES.map((game) => {
          const isNative = Boolean(game.nativeHref);
          const gameStat = stats?.games[game.id];

          return (
            <div
              key={game.id}
              className="card"
              style={{
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                justifyContent: 'space-between',
                borderColor: isNative ? 'var(--accent-green)' : 'var(--border)',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--r-md)',
                      background: game.accentSoft,
                      color: game.accent,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Icon name={game.icon} size={22} />
                  </div>
                  <span
                    className="chip"
                    style={{
                      background: isNative ? 'var(--accent-green-soft)' : 'var(--surface-2)',
                      color: isNative ? 'var(--accent-green)' : 'var(--text-muted)',
                      fontWeight: 700,
                      fontSize: 12,
                    }}
                  >
                    {isNative ? t('status.native') : t('status.phase3')}
                  </span>
                </div>

                <h2
                  style={{
                    margin: '0 0 8px',
                    fontSize: 20,
                    fontWeight: 800,
                    fontFamily: 'var(--font-display)',
                  }}
                >
                  {t(`cards.${game.id}.title`)}
                </h2>

                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.55,
                    color: 'var(--text-muted)',
                  }}
                >
                  {t(`cards.${game.id}.description`)}
                </p>

                {isNative && gameStat && gameStat.played > 0 && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: '8px 12px',
                      borderRadius: 'var(--r-sm)',
                      background: 'var(--surface-2)',
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      display: 'flex',
                      gap: 14,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      {t('stats.played')}: <strong style={{ color: 'var(--text)' }}>{gameStat.played}</strong>
                    </span>
                    <span>
                      {t('stats.winRate')}: <strong style={{ color: 'var(--text)' }}>{gameStat.win_rate}%</strong>
                    </span>
                    <span>
                      XP: <strong style={{ color: 'var(--text)' }}>+{gameStat.total_xp}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 6 }}>
                {isNative && game.nativeHref ? (
                  <Link
                    href={game.nativeHref}
                    className="btn btn-primary"
                    style={{
                      textDecoration: 'none',
                      padding: '10px 18px',
                      fontSize: 14,
                      width: '100%',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon name="play" size={14} />
                    <span>{t('actions.playNow')}</span>
                  </Link>
                ) : (
                  <a
                    href={game.legacyHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-secondary"
                    style={{
                      textDecoration: 'none',
                      padding: '10px 16px',
                      fontSize: 13,
                      width: '100%',
                      justifyContent: 'center',
                    }}
                  >
                    <span>{t('actions.openLegacy')}</span>
                    <Icon name="arrow-right" size={14} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
