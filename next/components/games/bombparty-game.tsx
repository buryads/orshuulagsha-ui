'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useCurrentUser } from '@/lib/use-current-user';
import {
  checkBombPartyWord,
  getBombPartyPrompt,
  recordGameSession,
  type BombPartyPromptData,
  type RecordGameSessionResult,
} from '@/lib/api/games';
import {
  BURYAT_QUICK_KEYS,
  calculateBombPartyPoints,
  todayDailyPuzzleKey,
} from '@/lib/games/phase2';

type BombPhase = 'idle' | 'playing' | 'gameover';

interface AcceptedWordEntry {
  word: string;
  syllable: string;
  points: number;
  translation: string | null;
}

const MAX_LIVES = 3;

export function BombPartyGame() {
  const t = useTranslations('games');
  const { signedIn } = useCurrentUser();

  const [mode, setMode] = useState<'practice' | 'daily'>('practice');
  const [phase, setPhase] = useState<BombPhase>('idle');
  const [prompt, setPrompt] = useState<BombPartyPromptData | null>(null);
  const [lives, setLives] = useState<number>(MAX_LIVES);
  const [round, setRound] = useState<number>(1);
  const [timeLeft, setTimeLeft] = useState<number>(13);
  const [maxTime, setMaxTime] = useState<number>(13);

  const [input, setInput] = useState<string>('');
  const [checking, setChecking] = useState<boolean>(false);
  const [loadingPrompt, setLoadingPrompt] = useState<boolean>(false);

  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [acceptedWords, setAcceptedWords] = useState<AcceptedWordEntry[]>([]);
  const [recentSyllables, setRecentSyllables] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'ok' | 'boom'; text: string } | null>(null);
  const [sessionResult, setSessionResult] = useState<RecordGameSessionResult | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const sessionSubmittedRef = useRef<boolean>(false);
  const explodingRef = useRef<boolean>(false);

  const fetchNextPrompt = useCallback(
    async (nextRound: number, excludeList: string[]) => {
      setLoadingPrompt(true);
      try {
        const data = await getBombPartyPrompt({
          round: nextRound,
          exclude: excludeList.slice(-8),
        });
        setPrompt(data);
        setTimeLeft(data.timer_sec);
        setMaxTime(data.timer_sec);
        setRecentSyllables((prev) => [...prev.slice(-7), data.syllable]);
        setTimeout(() => inputRef.current?.focus(), 20);
      } catch {
        setFeedback({ kind: 'error', text: t('bombparty.errors.loadFailed') });
      } finally {
        setLoadingPrompt(false);
        explodingRef.current = false;
      }
    },
    [t],
  );

  const startGame = async () => {
    setLives(MAX_LIVES);
    setRound(1);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setAcceptedWords([]);
    setRecentSyllables([]);
    setInput('');
    setFeedback(null);
    setSessionResult(null);
    sessionSubmittedRef.current = false;
    explodingRef.current = false;
    startedAtRef.current = Date.now();
    setPhase('playing');
    await fetchNextPrompt(1, []);
  };

  const finishGame = useCallback(
    async (finalScore: number, wordsCount: number, maxStreak: number) => {
      setPhase('gameover');
      if (sessionSubmittedRef.current) return;
      sessionSubmittedRef.current = true;
      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      try {
        const result = await recordGameSession({
          game: 'bombparty',
          mode,
          puzzle_key: mode === 'daily' ? todayDailyPuzzleKey() : null,
          won: wordsCount >= 3,
          score: finalScore,
          duration_sec: durationSec,
          meta: {
            words: wordsCount,
            best_streak: maxStreak,
          },
        });
        setSessionResult(result);
      } catch {
        // Non-blocking XP recording
      }
    },
    [mode],
  );

  const handleBombExplode = useCallback(() => {
    if (explodingRef.current || phase !== 'playing') return;
    explodingRef.current = true;

    const nextLives = lives - 1;
    setLives(nextLives);
    setStreak(0);
    setInput('');
    setFeedback({ kind: 'boom', text: t('bombparty.boom') });

    if (nextLives <= 0) {
      void finishGame(score, acceptedWords.length, bestStreak);
    } else {
      const nextRound = round + 1;
      setRound(nextRound);
      void fetchNextPrompt(nextRound, recentSyllables);
    }
  }, [
    phase,
    lives,
    t,
    finishGame,
    score,
    acceptedWords.length,
    bestStreak,
    round,
    fetchNextPrompt,
    recentSyllables,
  ]);

  useEffect(() => {
    if (phase !== 'playing' || loadingPrompt || checking || !prompt) return;
    if (timeLeft <= 0) {
      handleBombExplode();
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
  }, [phase, loadingPrompt, checking, prompt, timeLeft, handleBombExplode]);

  const insertQuickChar = (ch: string) => {
    const el = inputRef.current;
    if (!el) {
      setInput((prev) => prev + ch);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const next = input.slice(0, start) + ch + input.slice(end);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'playing' || checking || loadingPrompt || !prompt) return;

    const trimmed = input.trim();
    if (!trimmed) return;

    setChecking(true);
    try {
      const res = await checkBombPartyWord({
        syllable: prompt.syllable,
        word: trimmed,
        used_words: acceptedWords.map((w) => w.word),
      });

      if (!res.valid) {
        const reasonKey = res.reason ?? 'invalid_word';
        setFeedback({
          kind: 'error',
          text: t(`bombparty.reasons.${reasonKey}`),
        });
        inputRef.current?.select();
        return;
      }

      const nextStreak = streak + 1;
      const gained = calculateBombPartyPoints(res.points, nextStreak);
      const nextScore = score + gained;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      const translation = res.word_info?.translations?.[0] ?? null;

      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setScore(nextScore);
      setAcceptedWords((prev) => [
        { word: res.word, syllable: res.syllable, points: gained, translation },
        ...prev,
      ]);
      setInput('');
      setFeedback({
        kind: 'ok',
        text: translation
          ? `+${gained} · ${res.word} (${translation})`
          : `+${gained} · ${res.word}`,
      });

      const nextRound = round + 1;
      setRound(nextRound);
      await fetchNextPrompt(nextRound, [...recentSyllables, prompt.syllable]);
    } catch {
      setFeedback({ kind: 'error', text: t('bombparty.errors.checkFailed') });
    } finally {
      setChecking(false);
    }
  };

  const timerPct = maxTime > 0 ? Math.max(0, Math.min(100, (timeLeft / maxTime) * 100)) : 0;
  const isDanger = timeLeft <= 3;

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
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

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            disabled={phase === 'playing'}
            onClick={() => setMode('practice')}
            className={mode === 'practice' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ padding: '7px 12px', fontSize: 12 }}
          >
            {t('bombparty.modes.practice')}
          </button>
          <button
            type="button"
            disabled={phase === 'playing'}
            onClick={() => setMode('daily')}
            className={mode === 'daily' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ padding: '7px 12px', fontSize: 12 }}
          >
            {t('bombparty.modes.daily')}
          </button>
        </div>
      </div>

      {phase === 'idle' && (
        <div className="card" style={{ padding: 28, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: 'var(--tertiary-soft)',
              color: 'var(--tertiary)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto',
            }}
          >
            <Icon name="zap" size={28} />
          </div>
          <div>
            <h2
              style={{
                margin: '0 0 8px',
                fontSize: 24,
                fontWeight: 800,
                fontFamily: 'var(--font-display)',
              }}
            >
              {t('bombparty.intro.title')}
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.55 }}>
              {t('bombparty.intro.description')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void startGame()}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '14px 20px', fontSize: 15 }}
          >
            <Icon name="play" size={16} />
            <span>{t('bombparty.intro.start')}</span>
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} aria-label={t('bombparty.hud.lives')}>
              {Array.from({ length: MAX_LIVES }, (_, idx) => (
                <span
                  key={idx}
                  style={{
                    color: idx < lives ? 'var(--tertiary)' : 'var(--border-strong)',
                    display: 'inline-flex',
                  }}
                >
                  <Icon name={idx < lives ? 'heart-fill' : 'heart'} size={20} />
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12, fontSize: 13, fontWeight: 700 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Icon name="flame" size={15} />
                {streak}
              </span>
              <span>
                {t('bombparty.hud.words')}: {acceptedWords.length}
              </span>
              <span style={{ color: 'var(--primary)' }}>
                {t('bombparty.hud.score')}: {score}
              </span>
            </div>
          </div>

          <div
            style={{
              padding: '28px 20px',
              borderRadius: 'var(--r-md)',
              background: isDanger ? 'var(--tertiary-soft)' : 'var(--surface-2)',
              border: `2px solid ${isDanger ? 'var(--tertiary)' : 'var(--border)'}`,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              transition: 'border-color 0.2s, background 0.2s',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 14,
                fontWeight: 800,
                color: isDanger ? 'var(--tertiary)' : 'var(--text-muted)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Icon name="clock" size={16} />
              <span>{timeLeft}s</span>
            </div>

            <div
              style={{
                padding: '10px 28px',
                borderRadius: 999,
                background: isDanger ? 'var(--tertiary)' : 'var(--primary)',
                color: '#fff',
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: '0.08em',
                fontFamily: 'var(--font-display)',
                textTransform: 'uppercase',
              }}
            >
              {prompt ? prompt.syllable : '…'}
            </div>

            <div
              style={{
                width: '100%',
                maxWidth: 280,
                height: 6,
                borderRadius: 999,
                background: 'var(--surface)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${timerPct}%`,
                  height: '100%',
                  background: isDanger ? 'var(--tertiary)' : 'var(--accent-green)',
                  transition: 'width 0.35s linear',
                }}
              />
            </div>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('bombparty.inputPlaceholder')}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={checking || loadingPrompt}
                style={{
                  flex: 1,
                  padding: '12px 14px',
                  borderRadius: 'var(--r-sm)',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontSize: 16,
                  fontWeight: 600,
                }}
              />
              <button
                type="submit"
                disabled={checking || loadingPrompt || !input.trim()}
                className="btn btn-primary"
                style={{ padding: '12px 18px', fontSize: 14 }}
              >
                {t('bombparty.submit')}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {t('bombparty.quickKeys')}:
              </span>
              {BURYAT_QUICK_KEYS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => insertQuickChar(ch)}
                  className="btn btn-secondary"
                  style={{
                    minWidth: 42,
                    padding: '6px 12px',
                    fontSize: 16,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    justifyContent: 'center',
                  }}
                >
                  {ch}
                </button>
              ))}
            </div>
          </form>

          {feedback && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 'var(--r-sm)',
                fontSize: 13,
                fontWeight: 700,
                textAlign: 'center',
                background:
                  feedback.kind === 'ok'
                    ? 'var(--accent-green-soft)'
                    : 'var(--tertiary-soft)',
                color:
                  feedback.kind === 'ok'
                    ? 'var(--accent-green)'
                    : 'var(--tertiary)',
              }}
            >
              {feedback.text}
            </div>
          )}

          {acceptedWords.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {acceptedWords.slice(0, 12).map((entry, idx) => (
                <span key={`${entry.word}-${idx}`} className="chip" style={{ fontSize: 12 }}>
                  {entry.word} <strong style={{ color: 'var(--accent-green)' }}>+{entry.points}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {phase === 'gameover' && (
        <div className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 18, textAlign: 'center' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--primary-50)',
              color: 'var(--primary)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto',
            }}
          >
            <Icon name="trophy" size={28} />
          </div>

          <div>
            <h2
              style={{
                margin: '0 0 6px',
                fontSize: 26,
                fontWeight: 800,
                fontFamily: 'var(--font-display)',
              }}
            >
              {t('bombparty.gameover.title')}
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
              {t('bombparty.gameover.subtitle', { words: acceptedWords.length })}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div style={{ padding: 12, borderRadius: 'var(--r-sm)', background: 'var(--surface-2)' }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{score}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('bombparty.hud.score')}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 'var(--r-sm)', background: 'var(--surface-2)' }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{acceptedWords.length}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('bombparty.hud.words')}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 'var(--r-sm)', background: 'var(--surface-2)' }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{bestStreak}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t('bombparty.gameover.bestStreak')}</div>
            </div>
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

          {acceptedWords.length > 0 && (
            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                {t('bombparty.gameover.playedWords')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {acceptedWords.map((entry, idx) => (
                  <span key={`${entry.word}-${idx}`} className="chip" style={{ fontSize: 12 }}>
                    {entry.word}
                    {entry.translation ? ` — ${entry.translation}` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => void startGame()}
              className="btn btn-primary"
              style={{ padding: '11px 20px', fontSize: 14 }}
            >
              {t('bombparty.gameover.playAgain')}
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
