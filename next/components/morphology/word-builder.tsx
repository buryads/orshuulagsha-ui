'use client';

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import axios from 'axios';
import { useLocale, useTranslations } from 'next-intl';
import { BurKeyboard } from '@/components/home/bur-keyboard';
import { useBurKeyboard } from '@/components/home/use-bur-keyboard';
import { Icon } from '@/components/ui/icon';
import {
  buildWord,
  whyWrong,
  type BuildWordResponse,
  type MorphPos,
  type NounCase,
  type VerbForm,
  type VerbPerson,
  type WhyWrongKind,
  type WhyWrongResponse,
} from '@/lib/api/morphology';

interface StarterWord {
  lemma: string;
  pos: MorphPos;
  glossKey: string;
}

const STARTER_NOUNS: readonly StarterWord[] = [
  { lemma: 'гэр', pos: 'noun', glossKey: 'starter.ger' },
  { lemma: 'нохой', pos: 'noun', glossKey: 'starter.nohoy' },
  { lemma: 'морин', pos: 'noun', glossKey: 'starter.morin' },
  { lemma: 'уһан', pos: 'noun', glossKey: 'starter.uhan' },
  { lemma: 'тала', pos: 'noun', glossKey: 'starter.tala' },
];

const STARTER_VERBS: readonly StarterWord[] = [
  { lemma: 'ажаллаха', pos: 'verb', glossKey: 'starter.azhallaha' },
  { lemma: 'ябаха', pos: 'verb', glossKey: 'starter.yabaha' },
  { lemma: 'хэлэхэ', pos: 'verb', glossKey: 'starter.helehe' },
  { lemma: 'уншаха', pos: 'verb', glossKey: 'starter.unshaha' },
];

const NOUN_CASES: readonly NounCase[] = ['nom', 'gen', 'dat', 'acc', 'abl', 'ins', 'com'];

const VERB_FORMS: readonly VerbForm[] = [
  'prs',
  'prt',
  'imp',
  'fut_ptcp',
  'impf_ptcp',
  'prf_ptcp',
  'conv_impf',
  'conv_mod',
  'conv_cond',
];

const ALL_PERSONS: readonly VerbPerson[] = ['1sg', '2sg', '3sg', '1pl', '2pl', '3pl'];
const IMP_PERSONS: readonly VerbPerson[] = ['2sg', '2pl'];

interface DrillItem {
  id: string;
  lemma: string;
  pos: MorphPos;
  case?: NounCase;
  form?: VerbForm;
  person?: VerbPerson;
  expected: string;
}

const DRILL_ITEMS: readonly DrillItem[] = [
  { id: 'ger-dat', lemma: 'гэр', pos: 'noun', case: 'dat', expected: 'гэртэ' },
  { id: 'ger-gen', lemma: 'гэр', pos: 'noun', case: 'gen', expected: 'гэрэй' },
  { id: 'ger-abl', lemma: 'гэр', pos: 'noun', case: 'abl', expected: 'гэрһээ' },
  { id: 'nohoy-dat', lemma: 'нохой', pos: 'noun', case: 'dat', expected: 'нохойдо' },
  { id: 'morin-ins', lemma: 'морин', pos: 'noun', case: 'ins', expected: 'морёор' },
  { id: 'yabaha-prs-1sg', lemma: 'ябаха', pos: 'verb', form: 'prs', person: '1sg', expected: 'ябанаб' },
  { id: 'helehe-prs-2sg', lemma: 'хэлэхэ', pos: 'verb', form: 'prs', person: '2sg', expected: 'хэлэнэш' },
  { id: 'azhallaha-prs-3sg', lemma: 'ажаллаха', pos: 'verb', form: 'prs', person: '3sg', expected: 'ажаллана' },
];

type ModeTab = 'builder' | 'drill';

export function WordBuilder(): ReactElement {
  const t = useTranslations('wordBuilder');
  const locale = useLocale();

  const [tab, setTab] = useState<ModeTab>('builder');

  // Builder state
  const [pos, setPos] = useState<MorphPos>('noun');
  const [lemma, setLemma] = useState('гэр');
  const [nounCase, setNounCase] = useState<NounCase>('dat');
  const [possessive3, setPossessive3] = useState(false);
  const [verbForm, setVerbForm] = useState<VerbForm>('prs');
  const [verbPerson, setVerbPerson] = useState<VerbPerson>('1sg');
  const [buildLoading, setBuildLoading] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [buildResult, setBuildResult] = useState<BuildWordResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const lemmaInputRef = useRef<HTMLInputElement | null>(null);
  const buildSeqRef = useRef(0);
  const lemmaKb = useBurKeyboard(lemmaInputRef, lemma, setLemma, { maxLength: 64 });

  // Drill state
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillAnswer, setDrillAnswer] = useState('');
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);
  const [drillResult, setDrillResult] = useState<WhyWrongResponse | null>(null);
  const [drillSolved, setDrillSolved] = useState(0);

  const drillInputRef = useRef<HTMLInputElement | null>(null);
  const drillKb = useBurKeyboard(drillInputRef, drillAnswer, setDrillAnswer, { maxLength: 64 });

  const canPossessive3 = pos === 'noun' && (nounCase === 'nom' || nounCase === 'acc');
  const activePossessive = canPossessive3 && possessive3 ? '3' : undefined;
  const needsPerson = pos === 'verb' && (verbForm === 'prs' || verbForm === 'prt' || verbForm === 'imp');
  const personOptions = verbForm === 'imp' ? IMP_PERSONS : ALL_PERSONS;
  const effectivePerson: VerbPerson | undefined = needsPerson
    ? verbForm === 'imp' && !IMP_PERSONS.includes(verbPerson)
      ? '2sg'
      : verbPerson
    : undefined;

  const runBuild = useCallback(async () => {
    const clean = lemma.trim();
    if (!clean) return;
    const seq = ++buildSeqRef.current;
    setBuildLoading(true);
    setBuildError(null);
    try {
      const res = await buildWord(
        pos === 'noun'
          ? {
              lemma: clean,
              pos: 'noun',
              case: nounCase,
              number: 'sg',
              possessive: activePossessive,
            }
          : {
              lemma: clean,
              pos: 'verb',
              form: verbForm,
              person: effectivePerson,
            },
      );
      if (seq !== buildSeqRef.current) return;
      setBuildResult(res);
    } catch (err) {
      if (seq !== buildSeqRef.current) return;
      setBuildResult(null);
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 422 && msg) {
          setBuildError(msg);
        } else if (status === 503) {
          setBuildError(t('unavailable'));
        } else if (status === 429) {
          setBuildError(t('rateLimit'));
        } else {
          setBuildError(t('error'));
        }
      } else {
        setBuildError(t('error'));
      }
    } finally {
      if (seq === buildSeqRef.current) {
        setBuildLoading(false);
      }
    }
  }, [lemma, pos, nounCase, activePossessive, verbForm, effectivePerson, t]);

  useEffect(() => {
    if (tab !== 'builder') return;
    const timer = window.setTimeout(() => {
      void runBuild();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [tab, runBuild]);

  const handlePosSwitch = (nextPos: MorphPos) => {
    setPos(nextPos);
    setBuildError(null);
    if (nextPos === 'noun' && STARTER_VERBS.some((v) => v.lemma === lemma)) {
      setLemma(STARTER_NOUNS[0]?.lemma ?? 'гэр');
    } else if (nextPos === 'verb' && STARTER_NOUNS.some((n) => n.lemma === lemma)) {
      setLemma(STARTER_VERBS[0]?.lemma ?? 'ажаллаха');
    }
  };

  const handleCopy = async () => {
    if (!buildResult?.surface || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(buildResult.surface);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const currentDrill = DRILL_ITEMS[drillIndex % DRILL_ITEMS.length] ?? DRILL_ITEMS[0]!;

  const handleDrillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const answer = drillAnswer.trim();
    if (!answer || drillLoading) return;
    setDrillLoading(true);
    setDrillError(null);
    try {
      const res = await whyWrong(currentDrill.expected, answer, locale);
      setDrillResult(res);
      if (res.correct || res.kind === 'exact_match' || res.kind === 'valid_variant') {
        setDrillSolved((s) => s + 1);
      }
    } catch (err) {
      setDrillResult(null);
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const msg = (err.response?.data as { message?: string } | undefined)?.message;
        if (status === 422 && msg) {
          setDrillError(msg);
        } else if (status === 503) {
          setDrillError(t('unavailable'));
        } else {
          setDrillError(t('error'));
        }
      } else {
        setDrillError(t('error'));
      }
    } finally {
      setDrillLoading(false);
    }
  };

  const nextDrill = () => {
    setDrillIndex((idx) => (idx + 1) % DRILL_ITEMS.length);
    setDrillAnswer('');
    setDrillResult(null);
    setDrillError(null);
  };

  const kindLabel = (kind: WhyWrongKind): string => {
    const map: Record<WhyWrongKind, string> = {
      exact_match: t('drill.kinds.exact_match'),
      valid_variant: t('drill.kinds.valid_variant'),
      diacritic_typo: t('drill.kinds.diacritic_typo'),
      case_mismatch: t('drill.kinds.case_mismatch'),
      verb_form_mismatch: t('drill.kinds.verb_form_mismatch'),
      person_mismatch: t('drill.kinds.person_mismatch'),
      grammar_mismatch: t('drill.kinds.grammar_mismatch'),
      wrong_stem: t('drill.kinds.wrong_stem'),
      suffix_typo: t('drill.kinds.suffix_typo'),
      stem_typo: t('drill.kinds.stem_typo'),
      unknown_form: t('drill.kinds.unknown_form'),
      unavailable: t('unavailable'),
    };
    return map[kind];
  };

  const starters = pos === 'noun' ? STARTER_NOUNS : STARTER_VERBS;

  return (
    <div
      className="container fade-up"
      style={{
        paddingTop: 32,
        paddingBottom: 48,
        maxWidth: 840,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em', margin: 0 }}>
            {t('title')}
          </h1>
          <span className="chip chip-primary">GiellaLT · Beta</span>
        </div>
        <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 15 }}>
          {t('subtitle')}
        </p>
      </div>

      {/* Mode tabs */}
      <div role="tablist" aria-label={t('tabs.label')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'builder'}
          className={tab === 'builder' ? 'btn btn-primary' : 'btn btn-secondary'}
          onClick={() => setTab('builder')}
        >
          <Icon name="sliders-horizontal" size={15} /> {t('tabs.builder')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'drill'}
          className={tab === 'drill' ? 'btn btn-primary' : 'btn btn-secondary'}
          onClick={() => setTab('drill')}
        >
          <Icon name="target" size={15} /> {t('tabs.drill')}
        </button>
      </div>

      {tab === 'builder' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* POS switch */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={pos === 'noun' ? 'btn btn-primary' : 'btn btn-secondary'}
                aria-pressed={pos === 'noun'}
                onClick={() => handlePosSwitch('noun')}
                style={{ padding: '7px 14px', fontSize: 14 }}
              >
                {t('pos.noun')}
              </button>
              <button
                type="button"
                className={pos === 'verb' ? 'btn btn-primary' : 'btn btn-secondary'}
                aria-pressed={pos === 'verb'}
                onClick={() => handlePosSwitch('verb')}
                style={{ padding: '7px 14px', fontSize: 14 }}
              >
                {t('pos.verb')}
              </button>
            </div>

            {/* Starter words */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                {t('starterLabel')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {starters.map((item) => {
                  const selected = lemma.trim().toLowerCase() === item.lemma;
                  return (
                    <button
                      key={item.lemma}
                      type="button"
                      className={selected ? 'chip chip-primary' : 'chip'}
                      onClick={() => setLemma(item.lemma)}
                      style={{ cursor: 'pointer', padding: '6px 12px', fontSize: 14 }}
                    >
                      <strong>{item.lemma}</strong>
                      <span style={{ opacity: 0.75, marginLeft: 4 }}>· {t(item.glossKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom lemma input */}
            <div>
              <label
                htmlFor="morph-lemma-input"
                style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}
              >
                {t('lemmaLabel')}
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  id="morph-lemma-input"
                  ref={lemmaInputRef}
                  {...lemmaKb.fieldProps}
                  type="text"
                  value={lemma}
                  onChange={(e) => setLemma(e.target.value)}
                  maxLength={64}
                  placeholder={pos === 'noun' ? t('lemmaPlaceholderNoun') : t('lemmaPlaceholderVerb')}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    fontSize: 16,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-md)',
                  }}
                />
                <button
                  className="btn-icon"
                  {...lemmaKb.toggleProps}
                  style={{ color: lemmaKb.open ? 'var(--primary)' : 'var(--text-muted)' }}
                >
                  <Icon name="keyboard" size={18} />
                </button>
              </div>
              {lemmaKb.open && (
                <div style={{ marginTop: 10 }}>
                  <BurKeyboard {...lemmaKb.panelProps} />
                </div>
              )}
            </div>

            {/* Noun controls */}
            {pos === 'noun' && (
              <>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {t('casesLabel')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {NOUN_CASES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={nounCase === c ? 'btn btn-primary' : 'btn btn-secondary'}
                        aria-pressed={nounCase === c}
                        onClick={() => setNounCase(c)}
                        style={{ padding: '6px 12px', fontSize: 13 }}
                      >
                        {t(`cases.${c}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {canPossessive3 && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={possessive3}
                      onChange={(e) => setPossessive3(e.target.checked)}
                    />
                    {t('possessive3')}
                  </label>
                )}
              </>
            )}

            {/* Verb controls */}
            {pos === 'verb' && (
              <>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {t('formsLabel')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {VERB_FORMS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={verbForm === f ? 'btn btn-primary' : 'btn btn-secondary'}
                        aria-pressed={verbForm === f}
                        onClick={() => setVerbForm(f)}
                        style={{ padding: '6px 12px', fontSize: 13 }}
                      >
                        {t(`forms.${f}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {needsPerson && (
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8 }}>
                      {t('personsLabel')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {personOptions.map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={effectivePerson === p ? 'btn btn-primary' : 'btn btn-secondary'}
                          aria-pressed={effectivePerson === p}
                          onClick={() => setVerbPerson(p)}
                          style={{ padding: '6px 12px', fontSize: 13 }}
                        >
                          {t(`persons.${p}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Build Result */}
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                {t('resultLabel')}
              </span>
              {buildResult?.surface && (
                <span
                  className={buildResult.confirmed ? 'chip chip-primary' : 'chip'}
                  style={{ fontSize: 12 }}
                >
                  {buildResult.confirmed ? (
                    <>
                      <Icon name="check" size={13} /> {t('confirmed')}
                    </>
                  ) : (
                    t('unconfirmed')
                  )}
                </span>
              )}
            </div>

            {buildLoading ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 15, margin: 0 }}>{t('loading')}</p>
            ) : buildError ? (
              <p role="alert" style={{ color: 'var(--tertiary-700)', fontSize: 15, margin: 0 }}>
                {buildError}
              </p>
            ) : buildResult?.surface ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}>
                    {buildResult.surface}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCopy}
                    style={{ padding: '6px 10px', fontSize: 13 }}
                  >
                    <Icon name={copied ? 'check' : 'copy'} size={14} />{' '}
                    {copied ? t('copied') : t('copy')}
                  </button>
                </div>

                {buildResult.forms.length > 1 && (
                  <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                    {t('variants')}: <strong>{buildResult.forms.join(', ')}</strong>
                  </div>
                )}

                {buildResult.tags && (
                  <code style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {buildResult.tags}
                  </code>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 15, margin: 0 }}>
                {t('noForm')}
              </p>
            )}

            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
              {t('sourceNote')}
            </p>
          </section>
        </div>
      ) : (
        /* Drill Tab: "Проверь себя" powered by /api/morphology/why-wrong */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span className="chip chip-primary">
                {t('drill.progress', { current: (drillIndex % DRILL_ITEMS.length) + 1, total: DRILL_ITEMS.length })}
              </span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {t('drill.score', { count: drillSolved })}
              </span>
            </div>

            <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
                {t('drill.taskLabel')}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>
                {currentDrill.pos === 'noun' && currentDrill.case
                  ? t('drill.promptNoun', {
                      lemma: currentDrill.lemma,
                      caseName: t(`cases.${currentDrill.case}`),
                    })
                  : t('drill.promptVerb', {
                      lemma: currentDrill.lemma,
                      formName: currentDrill.form ? t(`forms.${currentDrill.form}`) : '',
                      personName: currentDrill.person ? t(`persons.${currentDrill.person}`) : '',
                    })}
              </div>
            </div>

            <form onSubmit={handleDrillSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  ref={drillInputRef}
                  {...drillKb.fieldProps}
                  type="text"
                  value={drillAnswer}
                  onChange={(e) => setDrillAnswer(e.target.value)}
                  maxLength={64}
                  placeholder={t('drill.placeholder')}
                  disabled={drillLoading}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    fontSize: 16,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-md)',
                  }}
                />
                <button
                  className="btn-icon"
                  {...drillKb.toggleProps}
                  style={{ color: drillKb.open ? 'var(--primary)' : 'var(--text-muted)' }}
                >
                  <Icon name="keyboard" size={18} />
                </button>
              </div>

              {drillKb.open && <BurKeyboard {...drillKb.panelProps} />}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={drillLoading || !drillAnswer.trim()}
                >
                  {drillLoading ? t('drill.checking') : t('drill.check')}
                </button>
                <button type="button" className="btn btn-secondary" onClick={nextDrill}>
                  {t('drill.next')} <Icon name="arrow-right" size={14} />
                </button>
              </div>
            </form>
          </section>

          {drillError && (
            <div role="alert" className="card" style={{ padding: 14, color: 'var(--tertiary-700)' }}>
              {drillError}
            </div>
          )}

          {drillResult && (
            <section
              className="card"
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                borderColor:
                  drillResult.correct || drillResult.kind === 'exact_match' || drillResult.kind === 'valid_variant'
                    ? 'var(--primary)'
                    : 'var(--tertiary)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span
                  className={
                    drillResult.correct || drillResult.kind === 'exact_match' || drillResult.kind === 'valid_variant'
                      ? 'chip chip-primary'
                      : 'chip'
                  }
                >
                  {kindLabel(drillResult.kind)}
                </span>
              </div>

              <p style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{drillResult.hint}</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 12,
                }}
              >
                <div style={{ padding: 12, borderRadius: 'var(--r-md)', background: 'var(--surface)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                    {t('drill.yourAnswer')}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{drillResult.actual}</div>
                  {drillResult.actual_analysis.analyses[0] ? (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {drillResult.actual_analysis.analyses[0].lemma} —{' '}
                      {drillResult.actual_analysis.analyses[0].description}
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {t('drill.notRecognized')}
                    </div>
                  )}
                </div>

                <div style={{ padding: 12, borderRadius: 'var(--r-md)', background: 'var(--surface)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                    {t('drill.expectedAnswer')}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{drillResult.expected}</div>
                  {drillResult.expected_analysis.analyses[0] && (
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {drillResult.expected_analysis.analyses[0].lemma} —{' '}
                      {drillResult.expected_analysis.analyses[0].description}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
