'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useCurrentUser } from '@/lib/use-current-user';
import {
  getAliasWords,
  recordGameSession,
  type AliasWordCard,
  type RecordGameSessionResult,
} from '@/lib/api/games';
import {
  createAliasTeams,
  resolveAliasWinners,
  type AliasTeam,
} from '@/lib/games/phase2';

type AliasPhase = 'setup' | 'ready' | 'playing' | 'round-summary' | 'finished';

interface RoundWordLog {
  card: AliasWordCard;
  guessed: boolean;
}

const ROUND_DURATIONS = [45, 60, 90] as const;
const TARGET_SCORES = [10, 15, 25] as const;

export function AliasGame() {
  const t = useTranslations('games');
  const { signedIn } = useCurrentUser();

  const [phase, setPhase] = useState<AliasPhase>('setup');
  const [teamCount, setTeamCount] = useState<number>(2);
  const [teams, setTeams] = useState<AliasTeam[]>(() =>
    createAliasTeams(2, t('alias.teamDefault')),
  );
  const [roundDuration, setRoundDuration] = useState<number>(60);
  const [targetScore, setTargetScore] = useState<number>(15);
  const [lang, setLang] = useState<'bur' | 'ru'>('bur');

  const [deck, setDeck] = useState<AliasWordCard[]>([]);
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [loadingDeck, setLoadingDeck] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [currentTeamIdx, setCurrentTeamIdx] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [roundLog, setRoundLog] = useState<RoundWordLog[]>([]);
  const [totalGuessedAll, setTotalGuessedAll] = useState<number>(0);
  const [roundsPlayed, setRoundsPlayed] = useState<number>(0);
  const [sessionResult, setSessionResult] = useState<RecordGameSessionResult | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const sessionSubmittedRef = useRef<boolean>(false);
  const fetchingMoreRef = useRef<boolean>(false);

  const handleTeamCountChange = (count: number) => {
    setTeamCount(count);
    setTeams((prev) => {
      const defaults = createAliasTeams(count, t('alias.teamDefault'));
      return defaults.map((d, i) => ({
        ...d,
        name: prev[i]?.name?.trim() ? prev[i].name : d.name,
      }));
    });
  };

  const handleTeamNameChange = (id: number, name: string) => {
    setTeams((prev) => prev.map((team) => (team.id === id ? { ...team, name } : team)));
  };

  const loadMoreWords = useCallback(async () => {
    if (fetchingMoreRef.current) return;
    fetchingMoreRef.current = true;
    try {
      const res = await getAliasWords({ count: 60, lang });
      setDeck((prev) => [...prev, ...res.words]);
    } catch {
      // Keep current deck if background top-up fails
    } finally {
      fetchingMoreRef.current = false;
    }
  }, [lang]);

  const startGame = async () => {
    setLoadingDeck(true);
    setError(null);
    sessionSubmittedRef.current = false;
    setSessionResult(null);
    startedAtRef.current = Date.now();

    try {
      const res = await getAliasWords({ count: 60, lang });
      if (res.words.length === 0) {
        setError(t('alias.errors.loadFailed'));
        return;
      }
      setDeck(res.words);
      setCardIndex(0);
      setTeams((prev) =>
        prev.map((team, idx) => ({
          ...team,
          name: team.name.trim() || `${t('alias.teamDefault')} ${idx + 1}`,
          score: 0,
        })),
      );
      setCurrentTeamIdx(0);
      setTotalGuessedAll(0);
      setRoundsPlayed(0);
      setRoundLog([]);
      setPhase('ready');
    } catch {
      setError(t('alias.errors.loadFailed'));
    } finally {
      setLoadingDeck(false);
    }
  };

  const startRound = () => {
    setRoundLog([]);
    setShowHint(false);
    setTimeLeft(roundDuration);
    setPhase('playing');
  };

  const finishRound = useCallback(() => {
    setPhase('round-summary');
    setRoundsPlayed((r) => r + 1);
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLeft <= 0) {
      finishRound();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, timeLeft, finishRound]);

  const currentCard = deck[cardIndex] ?? null;

  const advanceCard = useCallback(
    (guessed: boolean) => {
      if (phase !== 'playing' || !currentCard) return;
      setRoundLog((prev) => [...prev, { card: currentCard, guessed }]);
      setShowHint(false);
      const nextIdx = cardIndex + 1;
      setCardIndex(nextIdx);

      if (deck.length - nextIdx < 12) {
        void loadMoreWords();
      }
    },
    [phase, currentCard, cardIndex, deck.length, loadMoreWords],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        advanceCard(true);
      } else if (e.key === 'ArrowLeft' || e.key === ' ') {
        e.preventDefault();
        advanceCard(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, advanceCard]);

  const roundGuessedCount = useMemo(
    () => roundLog.filter((item) => item.guessed).length,
    [roundLog],
  );

  const toggleRoundLogItem = (index: number) => {
    setRoundLog((prev) =>
      prev.map((item, i) => (i === index ? { ...item, guessed: !item.guessed } : item)),
    );
  };

  const submitFinalSession = useCallback(
    async (finalTeams: AliasTeam[], totalGuessed: number) => {
      if (sessionSubmittedRef.current) return;
      sessionSubmittedRef.current = true;
      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      try {
        const result = await recordGameSession({
          game: 'alias',
          mode: 'party',
          won: totalGuessed > 0,
          score: totalGuessed * 10,
          duration_sec: durationSec,
          meta: {
            teams: finalTeams.length,
            target_score: targetScore,
            guessed: totalGuessed,
            lang,
          },
        });
        setSessionResult(result);
      } catch {
        // Non-blocking XP recording
      }
    },
    [lang, targetScore],
  );

  const commitRoundAndContinue = (forceFinish = false) => {
    const updatedTeams = teams.map((team, idx) =>
      idx === currentTeamIdx ? { ...team, score: team.score + roundGuessedCount } : team,
    );
    const updatedTotalGuessed = totalGuessedAll + roundGuessedCount;
    setTeams(updatedTeams);
    setTotalGuessedAll(updatedTotalGuessed);

    const nextTeamIdx = (currentTeamIdx + 1) % updatedTeams.length;
    const reachedTarget = updatedTeams.some((team) => team.score >= targetScore);
    const completedFullCycle = nextTeamIdx === 0;

    if (forceFinish || (reachedTarget && completedFullCycle)) {
      setPhase('finished');
      void submitFinalSession(updatedTeams, updatedTotalGuessed);
    } else {
      setCurrentTeamIdx(nextTeamIdx);
      setPhase('ready');
    }
  };

  const winners = useMemo(() => resolveAliasWinners(teams), [teams]);
  const currentTeam = teams[currentTeamIdx] ?? teams[0];
  const progressPct = Math.max(0, Math.min(100, (timeLeft / roundDuration) * 100));

  return (
    <div style={{ maxWidth: 660, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <Link
          href="/games"
          className="btn btn-secondary"
          style={{ textDecoration: 'none', padding: '7px 14px', fontSize: 13 }}
        >
          <Icon name="arrow-left" size={14} />
          <span>{t('wordle.backToHub')}</span>
        </Link>

        {phase !== 'setup' && phase !== 'finished' && (
          <div className="chip" style={{ fontSize: 12, fontWeight: 700 }}>
            {t('alias.targetBadge', { target: targetScore })}
          </div>
        )}
      </div>

      {error && (
        <div
          className="card"
          style={{
            padding: '12px 16px',
            borderColor: 'var(--tertiary)',
            background: 'var(--tertiary-soft)',
            color: 'var(--tertiary)',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {phase === 'setup' && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
              {t('alias.setup.teamCount')}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleTeamCountChange(n)}
                  className={teamCount === n ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ flex: 1, justifyContent: 'center', padding: '10px 12px', fontSize: 14 }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {teams.map((team, idx) => (
              <label key={team.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t('alias.teamDefault')} {idx + 1}
                </span>
                <input
                  type="text"
                  value={team.name}
                  maxLength={24}
                  onChange={(e) => handleTeamNameChange(team.id, e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--r-sm)',
                    border: '1px solid var(--border-strong)',
                    background: 'var(--surface)',
                    color: 'var(--text)',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                />
              </label>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                {t('alias.setup.roundDuration')}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {ROUND_DURATIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setRoundDuration(sec)}
                    className={roundDuration === sec ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: 13 }}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                {t('alias.setup.targetScore')}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {TARGET_SCORES.map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => setTargetScore(pts)}
                    className={targetScore === pts ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ flex: 1, justifyContent: 'center', padding: '8px 10px', fontSize: 13 }}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              {t('alias.setup.wordLang')}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setLang('bur')}
                className={lang === 'bur' ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ flex: 1, justifyContent: 'center', padding: '9px 12px', fontSize: 13 }}
              >
                {t('alias.setup.langBur')}
              </button>
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={lang === 'ru' ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ flex: 1, justifyContent: 'center', padding: '9px 12px', fontSize: 13 }}
              >
                {t('alias.setup.langRu')}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void startGame()}
            disabled={loadingDeck}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '13px 20px', fontSize: 15 }}
          >
            <Icon name="play" size={16} />
            <span>{loadingDeck ? t('alias.loading') : t('alias.setup.start')}</span>
          </button>
        </div>
      )}

      {phase === 'ready' && currentTeam && (
        <div className="card" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            {teams.map((team, idx) => (
              <div
                key={team.id}
                className="chip"
                style={{
                  background: idx === currentTeamIdx ? 'var(--primary-50)' : 'var(--surface-2)',
                  color: idx === currentTeamIdx ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {team.name}: {team.score}
              </div>
            ))}
          </div>

          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
              {t('alias.ready.upNext')}
            </div>
            <h2
              style={{
                margin: '6px 0 8px',
                fontSize: 28,
                fontWeight: 800,
                fontFamily: 'var(--font-display)',
              }}
            >
              {currentTeam.name}
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
              {t('alias.ready.instruction', { seconds: roundDuration })}
            </p>
          </div>

          <button
            type="button"
            onClick={startRound}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '14px 20px', fontSize: 16 }}
          >
            <Icon name="play" size={16} />
            <span>{t('alias.ready.startRound', { seconds: roundDuration })}</span>
          </button>
        </div>
      )}

      {phase === 'playing' && currentTeam && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>
              {currentTeam.name}
            </div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 800,
                fontSize: 22,
                fontVariantNumeric: 'tabular-nums',
                color: timeLeft <= 10 ? 'var(--tertiary)' : 'var(--text)',
              }}
            >
              <Icon name="clock" size={18} />
              <span>{timeLeft}s</span>
            </div>
          </div>

          <div
            style={{
              height: 6,
              borderRadius: 999,
              background: 'var(--surface-2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: '100%',
                background: timeLeft <= 10 ? 'var(--tertiary)' : 'var(--primary)',
                transition: 'width 0.35s linear',
              }}
            />
          </div>

          <div
            style={{
              padding: '36px 20px',
              borderRadius: 'var(--r-md)',
              background: 'var(--surface-2)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              minHeight: 190,
              justifyContent: 'center',
            }}
          >
            {currentCard ? (
              <>
                <div
                  style={{
                    fontSize: 'clamp(28px, 6vw, 42px)',
                    fontWeight: 800,
                    fontFamily: 'var(--font-display)',
                    letterSpacing: '-0.02em',
                    wordBreak: 'break-word',
                  }}
                >
                  {currentCard.word}
                </div>

                {showHint ? (
                  <div
                    style={{
                      fontSize: 15,
                      color: 'var(--text-muted)',
                      padding: '6px 14px',
                      borderRadius: 'var(--r-sm)',
                      background: 'var(--surface)',
                    }}
                  >
                    {currentCard.hint}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    <Icon name="lightbulb" size={14} />
                    <span>{t('alias.playing.showHint')}</span>
                  </button>
                )}
              </>
            ) : (
              <div style={{ color: 'var(--text-muted)' }}>{t('alias.loading')}</div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button
              type="button"
              onClick={() => advanceCard(false)}
              className="btn btn-secondary"
              style={{ justifyContent: 'center', padding: '16px 12px', fontSize: 15, fontWeight: 700 }}
            >
              <Icon name="x" size={18} />
              <span>{t('alias.playing.skip')}</span>
            </button>
            <button
              type="button"
              onClick={() => advanceCard(true)}
              className="btn btn-primary"
              style={{
                justifyContent: 'center',
                padding: '16px 12px',
                fontSize: 15,
                fontWeight: 700,
                background: 'var(--accent-green)',
                borderColor: 'var(--accent-green)',
              }}
            >
              <Icon name="check" size={18} />
              <span>{t('alias.playing.guessed')}</span>
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
            <span>
              {t('alias.playing.roundScore', { guessed: roundGuessedCount, total: roundLog.length })}
            </span>
            <span>{t('alias.playing.shortcuts')}</span>
          </div>
        </div>
      )}

      {phase === 'round-summary' && currentTeam && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
              {t('alias.summary.title', { team: currentTeam.name })}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent-green)', marginTop: 4 }}>
              +{roundGuessedCount}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              {t('alias.summary.tapToToggle')}
            </p>
          </div>

          {roundLog.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
              {roundLog.map((item, idx) => (
                <button
                  key={`${item.card.word}-${idx}`}
                  type="button"
                  onClick={() => toggleRoundLogItem(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 'var(--r-sm)',
                    border: `1px solid ${item.guessed ? 'var(--accent-green)' : 'var(--border)'}`,
                    background: item.guessed ? 'var(--accent-green-soft)' : 'var(--surface-2)',
                    color: 'var(--text)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{item.card.word}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.card.hint}</div>
                  </div>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 13,
                      color: item.guessed ? 'var(--accent-green)' : 'var(--text-muted)',
                    }}
                  >
                    {item.guessed ? '+1' : '0'}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)', padding: 12 }}>
              {t('alias.summary.noWords')}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => commitRoundAndContinue(false)}
              className="btn btn-primary"
              style={{ flex: 1, justifyContent: 'center', padding: '12px 18px', fontSize: 14 }}
            >
              {t('alias.summary.nextTurn')}
            </button>
            {roundsPlayed >= teams.length && (
              <button
                type="button"
                onClick={() => commitRoundAndContinue(true)}
                className="btn btn-secondary"
                style={{ justifyContent: 'center', padding: '12px 16px', fontSize: 14 }}
              >
                {t('alias.summary.finishGame')}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'finished' && (
        <div className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 18, textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--accent-green-soft)',
              color: 'var(--accent-green)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto',
            }}
          >
            <Icon name="trophy" size={28} />
          </div>

          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 700 }}>
              {winners.length > 1 ? t('alias.finished.tie') : t('alias.finished.winner')}
            </div>
            <h2
              style={{
                margin: '6px 0 0',
                fontSize: 28,
                fontWeight: 800,
                fontFamily: 'var(--font-display)',
              }}
            >
              {winners.map((w) => w.name).join(' · ')}
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...teams]
              .sort((a, b) => b.score - a.score)
              .map((team, idx) => (
                <div
                  key={team.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 'var(--r-sm)',
                    background: idx === 0 ? 'var(--primary-50)' : 'var(--surface-2)',
                    fontWeight: 700,
                  }}
                >
                  <span>
                    #{idx + 1} {team.name}
                  </span>
                  <span>{team.score}</span>
                </div>
              ))}
          </div>

          {sessionResult && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--r-sm)',
                background: 'var(--surface-2)',
                fontSize: 13,
              }}
            >
              {sessionResult.guest ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                  <span>
                    {t('wordle.guestXpHint', { xp: sessionResult.potential_xp ?? 0 })}
                  </span>
                  {!signedIn && (
                    <Link href="/signin" className="btn btn-primary" style={{ textDecoration: 'none', padding: '7px 14px', fontSize: 12 }}>
                      {t('banner.signInCta')}
                    </Link>
                  )}
                </div>
              ) : (
                <strong style={{ color: 'var(--accent-green)' }}>
                  +{sessionResult.xp_awarded} XP
                </strong>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="btn btn-primary"
              style={{ padding: '11px 20px', fontSize: 14 }}
            >
              {t('alias.finished.playAgain')}
            </button>
            <Link
              href="/games"
              className="btn btn-secondary"
              style={{ textDecoration: 'none', padding: '11px 20px', fontSize: 14 }}
            >
              {t('wordle.backToHub')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
