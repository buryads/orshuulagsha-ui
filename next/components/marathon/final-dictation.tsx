'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
  finalOpensOn,
  getFinal,
  postFinalAnswers,
  type FinalData,
  type FinalResult,
  type MarathonEvent,
} from '@/lib/api/events';
import { formatDate } from '@/lib/marathon/days';
import { saveGuestFinal } from '@/lib/marathon/guest-progress';
import { AudioButton } from './audio-button';

type Phase =
  | { name: 'intro' }
  | { name: 'loading' }
  | { name: 'loadError' }
  | { name: 'notOpen'; date: string }
  | { name: 'quiz'; data: FinalData; index: number; answers: Record<string, string | null> }
  | { name: 'sending'; data: FinalData; answers: Record<string, string | null> }
  | { name: 'sendError'; data: FinalData; answers: Record<string, string | null> }
  | { name: 'result'; result: FinalResult; questions: FinalData['questions']; answers: Record<string, string | null> };

export function FinalDictation({ event, signedIn }: { event: MarathonEvent; signedIn: boolean }): ReactElement {
  const t = useTranslations('marathon.final');
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>({ name: 'intro' });
  const [copied, setCopied] = useState(false);

  if (!event.final.open) {
    return (
      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 6px' }}>{t('title')}</h2>
        <p style={{ margin: 0 }}>{t('opensOn', { date: formatDate(event.final.opens_on, locale) })}</p>
      </section>
    );
  }

  const start = () => {
    setCopied(false);
    setPhase({ name: 'loading' });
    getFinal(event.slug)
      .then((data) => setPhase({ name: 'quiz', data, index: 0, answers: {} }))
      .catch((err: unknown) => {
        const date = finalOpensOn(err);
        setPhase(date ? { name: 'notOpen', date } : { name: 'loadError' });
      });
  };

  const send = async (data: FinalData, answers: Record<string, string | null>) => {
    setPhase({ name: 'sending', data, answers });
    try {
      const filled = Object.fromEntries(data.questions.map((q) => [q.id, answers[q.id] ?? null]));
      const result = await postFinalAnswers(event.slug, filled, data.seed);
      if (!signedIn && data.seed !== undefined) {
        saveGuestFinal(event.slug, { seed: String(data.seed), answers: filled });
      }
      setPhase({ name: 'result', result, questions: data.questions, answers: filled });
    } catch (err) {
      const date = finalOpensOn(err);
      setPhase(date ? { name: 'notOpen', date } : { name: 'sendError', data, answers });
    }
  };

  const shareResult = async (result: FinalResult) => {
    const text = t('shareText', { c: result.correct, t: result.total });
    const url = `${window.location.origin}/${locale}/marathon`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {
        return;
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const answer = (value: string | null) => {
    if (phase.name !== 'quiz') return;
    const q = phase.data.questions[phase.index];
    if (!q) return;
    const answers = { ...phase.answers, [q.id]: value };
    if (phase.index + 1 >= phase.data.questions.length) void send(phase.data, answers);
    else setPhase({ ...phase, index: phase.index + 1, answers });
  };

  const currentQuestion = phase.name === 'quiz' ? phase.data.questions[phase.index] : undefined;

  return (
    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>{t('title')}</h2>

      {phase.name === 'intro' && (
        <>
          <p style={{ margin: 0 }}>{t('intro')}</p>
          <div>
            <button type="button" className="btn btn-primary" onClick={start}>
              {t('start')}
            </button>
          </div>
        </>
      )}
      {phase.name === 'loading' && <p style={{ margin: 0, color: 'var(--text-muted)' }}>…</p>}
      {phase.name === 'notOpen' && <p style={{ margin: 0 }}>{t('opensOn', { date: formatDate(phase.date, locale) })}</p>}
      {phase.name === 'loadError' && (
        <div>
          <button type="button" className="btn btn-secondary" onClick={start}>
            {t('loadFailed')}
          </button>
        </div>
      )}

      {phase.name === 'quiz' && currentQuestion && (
        <QuestionStep
          key={currentQuestion.id}
          total={phase.data.questions.length}
          index={phase.index}
          question={currentQuestion}
          onAnswer={answer}
        />
      )}

      {(phase.name === 'sending' || phase.name === 'sendError') && (
        <div role={phase.name === 'sendError' ? 'alert' : 'status'} style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
          <span>{phase.name === 'sending' ? t('sending') : t('failed')}</span>
          {phase.name === 'sendError' && (
            <button type="button" className="btn btn-secondary" onClick={() => void send(phase.data, phase.answers)}>
              {t('loadFailed')}
            </button>
          )}
        </div>
      )}

      {phase.name === 'result' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p role="status" style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
            {phase.result.ready
              ? t('ready', { c: phase.result.correct, t: phase.result.total })
              : t('notReady', { c: phase.result.correct, t: phase.result.total })}
          </p>
          {phase.result.best !== null && phase.result.best > phase.result.correct && (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>{t('best', { n: phase.result.best })}</p>
          )}
          {phase.result.results && phase.questions.length > 0 && (
            <ol
              aria-label={t('feedbackTitle')}
              style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              {phase.questions.map((q, i) => {
                const verdict = phase.result.results?.[q.id];
                if (!verdict) return null;
                const given = phase.answers[q.id];
                return (
                  <li
                    key={q.id}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 10,
                      fontSize: 14,
                      background: verdict.correct ? 'var(--accent-green-soft)' : 'var(--tertiary-soft)',
                    }}
                  >
                    <span aria-hidden style={{ fontWeight: 700 }}>
                      {verdict.correct ? '✔' : '✖'}
                    </span>
                    <span style={{ flex: 1 }}>
                      <strong>{i + 1}.</strong>{' '}
                      {verdict.correct
                        ? verdict.answer
                        : `${given ?? t('skipped')} → ${t('rightAnswer', { answer: verdict.answer })}`}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {event.greetings_available && (
              <Link className="btn btn-primary" href="/cards">
                {t('sendCard')}
              </Link>
            )}
            {!phase.result.saved && !signedIn && (
              <Link className="btn btn-secondary" href={`/signin?next=${encodeURIComponent(`/${locale}/marathon`)}`}>
                {t('loginSave')}
              </Link>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => void shareResult(phase.result)}>
              {t('share')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={start}>
              {t('retry')}
            </button>
          </div>
          {copied && (
            <p role="status" style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              {t('copied')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function QuestionStep({
  index,
  total,
  question,
  onAnswer,
}: {
  index: number;
  total: number;
  question: FinalData['questions'][number];
  onAnswer: (value: string | null) => void;
}): ReactElement {
  const t = useTranslations('marathon.final');
  const [picked, setPicked] = useState<string | null>(null);
  const last = index + 1 >= total;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h3 ref={heading} tabIndex={-1} style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
        {t('question', { n: index + 1, total })}
      </h3>
      <div>
        <AudioButton url={question.audio_url} />
      </div>
      <div role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {question.options.map((opt) => (
          <label
            key={opt}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 14px',
              borderRadius: 12,
              border: `1px solid ${picked === opt ? 'var(--primary)' : 'var(--border)'}`,
              background: picked === opt ? 'var(--primary-50)' : 'var(--surface)',
              cursor: 'pointer',
            }}
          >
            <input type="radio" name={`final-${question.id}`} checked={picked === opt} onChange={() => setPicked(opt)} />
            {opt}
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-primary" disabled={!picked} onClick={() => onAnswer(picked)}>
          {last ? t('finish') : t('next')}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onAnswer(null)}>
          {t('skip')}
        </button>
      </div>
    </div>
  );
}
