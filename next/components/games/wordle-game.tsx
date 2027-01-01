'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Icon } from '@/components/ui/icon';
import { useCurrentUser } from '@/lib/use-current-user';
import {
  getGamesStats,
  getWordlePuzzle,
  recordGameSession,
  submitWordleGuess,
  type GamesStatsResponse,
  type RecordGameSessionResult,
  type TileState,
  type WordlePuzzleData,
  type WordleWordInfo,
} from '@/lib/api/games';
import {
  BURYAT_KEYBOARD_ROWS,
  buildShareText,
  mergeKeyStatuses,
  normalizeBuryatKey,
  type WordleRow,
} from '@/lib/games/wordle';

const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;

function tileColors(state?: TileState): { bg: string; border: string; color: string } {
  if (state === 'correct') {
    return { bg: '#2D8659', border: '#2D8659', color: '#FFFFFF' };
  }
  if (state === 'present') {
    return { bg: '#D49A00', border: '#D49A00', color: '#FFFFFF' };
  }
  if (state === 'absent') {
    return { bg: 'var(--neutral-700)', border: 'var(--neutral-700)', color: '#FFFFFF' };
  }
  return { bg: 'var(--surface)', border: 'var(--border-strong)', color: 'var(--text)' };
}

export function WordleGame() {
  const t = useTranslations('games');
  const locale = useLocale();
  const { signedIn } = useCurrentUser();

  const [mode, setMode] = useState<'daily' | 'practice'>('daily');
  const [puzzle, setPuzzle] = useState<WordlePuzzleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [rows, setRows] = useState<WordleRow[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [wordInfo, setWordInfo] = useState<WordleWordInfo | null>(null);
  const [sessionResult, setSessionResult] = useState<RecordGameSessionResult | null>(null);
  const [stats, setStats] = useState<GamesStatsResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 2600);
  }, []);

  const refreshStats = useCallback(() => {
    if (!signedIn) return;
    getGamesStats()
      .then(setStats)
      .catch(() => undefined);
  }, [signedIn]);

  const loadPuzzle = useCallback(
    async (targetMode: 'daily' | 'practice') => {
      setLoading(true);
      setRows([]);
      setCurrentGuess('');
      setStatus('playing');
      setWordInfo(null);
      setSessionResult(null);
      setNotice(null);
      setCopied(false);
      startedAtRef.current = Date.now();

      try {
        const data = await getWordlePuzzle(targetMode);
        setPuzzle(data);
        if (targetMode === 'daily' && data.already_completed && data.today_session) {
          setStatus(data.today_session.won ? 'won' : 'lost');
          setWordInfo(data.today_session.word_info);
        }
      } catch {
        showNotice(t('wordle.errors.loadFailed'));
      } finally {
        setLoading(false);
      }
    },
    [showNotice, t],
  );

  useEffect(() => {
    void loadPuzzle(mode);
  }, [mode, loadPuzzle]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const keyStatuses = useMemo(() => mergeKeyStatuses(rows), [rows]);

  const handleChar = useCallback(
    (char: string) => {
      if (status !== 'playing' || submitting || loading) return;
      setCurrentGuess((prev) => {
        const chars = Array.from(prev);
        if (chars.length >= WORD_LENGTH) return prev;
        return prev + char;
      });
    },
    [status, submitting, loading],
  );

  const handleDelete = useCallback(() => {
    if (status !== 'playing' || submitting || loading) return;
    setCurrentGuess((prev) => {
      const chars = Array.from(prev);
      chars.pop();
      return chars.join('');
    });
  }, [status, submitting, loading]);

  const handleEnter = useCallback(async () => {
    if (status !== 'playing' || submitting || loading || !puzzle) return;
    const chars = Array.from(currentGuess);
    if (chars.length < WORD_LENGTH) {
      showNotice(t('wordle.errors.notEnoughLetters'));
      return;
    }

    setSubmitting(true);
    try {
      const attempt = rows.length + 1;
      const result = await submitWordleGuess({
        puzzle_key: puzzle.puzzle_key,
        guess: currentGuess,
        attempt,
      });

      const nextRows = [...rows, { guess: result.guess, tiles: result.tiles }];
      setRows(nextRows);
      setCurrentGuess('');

      if (result.finished) {
        const won = result.solved;
        setStatus(won ? 'won' : 'lost');
        setWordInfo(result.word_info);

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAtRef.current) / 1000),
        );

        try {
          const recorded = await recordGameSession({
            game: 'wordle',
            mode: puzzle.mode,
            puzzle_key: puzzle.puzzle_key,
            won,
            attempts: nextRows.length,
            max_attempts: MAX_ATTEMPTS,
            duration_sec: durationSec,
          });
          setSessionResult(recorded);
          refreshStats();
        } catch {
          // Non-fatal: player still sees their completed board
        }
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const code = err.response?.data?.code as string | undefined;
        if (code === 'word_not_found') {
          showNotice(t('wordle.errors.wordNotFound'));
        } else if (code === 'invalid_length') {
          showNotice(t('wordle.errors.notEnoughLetters'));
        } else {
          showNotice(t('wordle.errors.submitFailed'));
        }
      } else {
        showNotice(t('wordle.errors.submitFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  }, [status, submitting, loading, puzzle, currentGuess, rows, showNotice, t, refreshStats]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        void handleEnter();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
        return;
      }
      const normalized = normalizeBuryatKey(e.key);
      if (normalized) {
        e.preventDefault();
        handleChar(normalized);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChar, handleDelete, handleEnter]);

  const handleShare = async () => {
    if (!puzzle || rows.length === 0) return;
    const text = buildShareText(puzzle.puzzle_key, rows, status === 'won', MAX_ATTEMPTS, locale);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showNotice(t('wordle.errors.copyFailed'));
    }
  };

  const wordleStats = stats?.games.wordle;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 620, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 'var(--r-pill)',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
          }}
        >
          {(['daily', 'practice'] as const).map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                style={{
                  padding: '7px 16px',
                  borderRadius: 'var(--r-pill)',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: active ? 'var(--primary)' : 'transparent',
                  color: active ? '#fff' : 'var(--text-muted)',
                  transition: 'background 0.15s ease',
                }}
              >
                {t(`wordle.modes.${m}`)}
              </button>
            );
          })}
        </div>

        <Link
          href="/games"
          className="btn btn-secondary"
          style={{ textDecoration: 'none', padding: '7px 14px', fontSize: 13 }}
        >
          <Icon name="arrow-left" size={14} />
          <span>{t('wordle.backToHub')}</span>
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--tertiary-soft)',
            color: 'var(--tertiary-700)',
            fontSize: 13,
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          {notice}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
          {t('wordle.loading')}
        </div>
      ) : (
        <>
          {puzzle?.already_completed && rows.length === 0 ? (
            <div className="card" style={{ padding: 24, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>
                {t('wordle.alreadyPlayedToday')}
              </div>
              {wordInfo && (
                <div style={{ fontSize: 15, color: 'var(--text-muted)' }}>
                  {t('wordle.revealedWord')}:{' '}
                  <strong style={{ color: 'var(--text)', textTransform: 'uppercase' }}>
                    {wordInfo.word}
                  </strong>
                  {wordInfo.translations.length > 0 && (
                    <span> — {wordInfo.translations.join(', ')}</span>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setMode('practice')}
                  style={{ padding: '10px 18px', fontSize: 14 }}
                >
                  {t('wordle.playPractice')}
                </button>
                {wordInfo && (
                  <Link
                    href={wordInfo.slug ? `/words/${wordInfo.slug}` : `/explore?q=${encodeURIComponent(wordInfo.word)}`}
                    className="btn btn-secondary"
                    style={{ textDecoration: 'none', padding: '10px 16px', fontSize: 14 }}
                  >
                    {t('wordle.openInDictionary')}
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateRows: `repeat(${MAX_ATTEMPTS}, 1fr)`,
                gap: 8,
                width: '100%',
                maxWidth: 340,
                margin: '0 auto',
              }}
              aria-label="Wordle board"
            >
              {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
                const submittedRow = rows[rowIdx];
                const isCurrent = rowIdx === rows.length && status === 'playing';
                const letters = submittedRow
                  ? Array.from(submittedRow.guess.toLocaleUpperCase('ru-RU'))
                  : isCurrent
                    ? Array.from(currentGuess.toLocaleUpperCase('ru-RU'))
                    : [];

                return (
                  <div
                    key={rowIdx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${WORD_LENGTH}, 1fr)`,
                      gap: 8,
                    }}
                  >
                    {Array.from({ length: WORD_LENGTH }).map((__, colIdx) => {
                      const ch = letters[colIdx] ?? '';
                      const state = submittedRow?.tiles[colIdx];
                      const colors = tileColors(state);

                      return (
                        <div
                          key={colIdx}
                          style={{
                            aspectRatio: '1 / 1',
                            display: 'grid',
                            placeItems: 'center',
                            borderRadius: 'var(--r-sm)',
                            fontSize: 24,
                            fontWeight: 800,
                            fontFamily: 'var(--font-display)',
                            background: colors.bg,
                            color: colors.color,
                            border: `2px solid ${
                              !state && ch ? 'var(--primary)' : colors.border
                            }`,
                            transition: 'background-color 0.2s ease, border-color 0.2s ease',
                          }}
                        >
                          {ch}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {status !== 'playing' && rows.length > 0 && (
            <div
              className="card"
              style={{
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                borderColor: status === 'won' ? 'var(--accent-green)' : 'var(--border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>
                  {status === 'won'
                    ? t('wordle.result.won', { attempts: rows.length })
                    : t('wordle.result.lost')}
                </div>
                {sessionResult && !sessionResult.guest && sessionResult.xp_awarded > 0 && (
                  <span
                    className="chip"
                    style={{
                      background: 'var(--accent-green-soft)',
                      color: 'var(--accent-green)',
                      fontWeight: 800,
                    }}
                  >
                    +{sessionResult.xp_awarded} XP
                  </span>
                )}
              </div>

              {wordInfo && (
                <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                  {t('wordle.revealedWord')}:{' '}
                  <strong style={{ color: 'var(--text)', textTransform: 'uppercase' }}>
                    {wordInfo.word}
                  </strong>
                  {wordInfo.translations.length > 0 && (
                    <span> — {wordInfo.translations.join(', ')}</span>
                  )}
                </div>
              )}

              {sessionResult?.guest && (sessionResult.potential_xp ?? 0) > 0 && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--r-sm)',
                    background: 'var(--primary-50)',
                    color: 'var(--primary-700)',
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    {t('wordle.guestXpHint', { xp: sessionResult.potential_xp ?? 0 })}
                  </span>
                  <Link
                    href="/signin"
                    className="btn btn-primary"
                    style={{ textDecoration: 'none', padding: '6px 12px', fontSize: 12 }}
                  >
                    {t('banner.signInCta')}
                  </Link>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleShare}
                  style={{ padding: '9px 16px', fontSize: 13 }}
                >
                  <Icon name="share" size={14} />
                  <span>{copied ? t('wordle.copied') : t('wordle.share')}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (mode === 'practice') {
                      void loadPuzzle('practice');
                    } else {
                      setMode('practice');
                    }
                  }}
                  style={{ padding: '9px 16px', fontSize: 13 }}
                >
                  {t('wordle.nextWord')}
                </button>
                {wordInfo && (
                  <Link
                    href={wordInfo.slug ? `/words/${wordInfo.slug}` : `/explore?q=${encodeURIComponent(wordInfo.word)}`}
                    className="btn btn-secondary"
                    style={{ textDecoration: 'none', padding: '9px 14px', fontSize: 13 }}
                  >
                    {t('wordle.openInDictionary')}
                  </Link>
                )}
              </div>
            </div>
          )}

          {!(puzzle?.already_completed && rows.length === 0) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, userSelect: 'none' }}>
              {BURYAT_KEYBOARD_ROWS.map((keyRow, rIdx) => (
                <div
                  key={rIdx}
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  {keyRow.map((k) => {
                    const isAction = k === 'ENTER' || k === 'DELETE';
                    const isBuryatSpecial = k === 'Ө' || k === 'Ү' || k === 'Һ';
                    const state = isAction ? undefined : keyStatuses[k];
                    const colors = state
                      ? tileColors(state)
                      : {
                          bg: isBuryatSpecial ? 'var(--primary-50)' : 'var(--surface-2)',
                          border: isBuryatSpecial ? 'var(--primary-200)' : 'var(--border)',
                          color: isBuryatSpecial ? 'var(--primary-700)' : 'var(--text)',
                        };

                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          if (k === 'ENTER') void handleEnter();
                          else if (k === 'DELETE') handleDelete();
                          else handleChar(k);
                        }}
                        style={{
                          minWidth: isAction ? 54 : 26,
                          flex: isAction ? '1.6 1 0' : '1 1 0',
                          maxWidth: isAction ? 74 : 42,
                          height: 44,
                          borderRadius: 'var(--r-xs)',
                          background: colors.bg,
                          color: colors.color,
                          border: `1px solid ${colors.border}`,
                          fontWeight: 700,
                          fontSize: isAction ? 11 : 14,
                          display: 'grid',
                          placeItems: 'center',
                          padding: '0 2px',
                        }}
                      >
                        {k === 'ENTER' ? '⏎' : k === 'DELETE' ? '⌫' : k}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-soft)', marginTop: 4 }}>
                {t('wordle.keyboardHint')}
              </div>
            </div>
          )}

          {signedIn && wordleStats && (
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>
                {t('wordle.yourStats')}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 10,
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{wordleStats.played}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t('stats.played')}</div>
                </div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{wordleStats.win_rate}%</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t('stats.winRate')}</div>
                </div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{wordleStats.current_streak}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t('stats.streak')}</div>
                </div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>+{wordleStats.total_xp}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>XP</div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
