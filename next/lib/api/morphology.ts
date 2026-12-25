import { normalizeBuryatH } from '@/lib/bur-text';
import { apiCall } from './client';

export type MorphPos = 'noun' | 'verb';

export type NounCase = 'nom' | 'gen' | 'dat' | 'acc' | 'abl' | 'ins' | 'com';

export type VerbForm =
  | 'prs'
  | 'prt'
  | 'imp'
  | 'fut_ptcp'
  | 'impf_ptcp'
  | 'prf_ptcp'
  | 'conv_impf'
  | 'conv_mod'
  | 'conv_cond';

export type VerbPerson = '1sg' | '2sg' | '3sg' | '1pl' | '2pl' | '3pl';

export interface BuildWordPayload {
  lemma: string;
  pos: MorphPos;
  case?: NounCase;
  number?: 'sg' | 'pl';
  possessive?: '3';
  form?: VerbForm;
  person?: VerbPerson;
}

export interface BuildWordResponse {
  surface: string | null;
  forms: string[];
  tags: string | null;
  confirmed: boolean;
  source: string;
  note?: string;
  available?: boolean;
  message?: string;
}

export interface MorphAnalysisItem {
  raw: string;
  lemma: string;
  pos: string | null;
  tags: string[];
  description: string;
}

export interface MorphWordAnalysis {
  word: string;
  analyses: MorphAnalysisItem[];
}

export type WhyWrongKind =
  | 'exact_match'
  | 'valid_variant'
  | 'diacritic_typo'
  | 'case_mismatch'
  | 'verb_form_mismatch'
  | 'person_mismatch'
  | 'grammar_mismatch'
  | 'wrong_stem'
  | 'suffix_typo'
  | 'stem_typo'
  | 'unknown_form'
  | 'unavailable';

export interface WhyWrongResponse {
  kind: WhyWrongKind;
  correct?: boolean;
  expected: string;
  actual: string;
  expected_analysis: MorphWordAnalysis;
  actual_analysis: MorphWordAnalysis;
  hint: string;
  source: string;
  available?: boolean;
}

export async function buildWord(payload: BuildWordPayload): Promise<BuildWordResponse> {
  const cleanPayload: Record<string, string> = {
    lemma: normalizeBuryatH(payload.lemma.trim()),
    pos: payload.pos,
  };
  if (payload.pos === 'noun') {
    if (payload.case) cleanPayload.case = payload.case;
    if (payload.number) cleanPayload.number = payload.number;
    if (payload.possessive) cleanPayload.possessive = payload.possessive;
  } else {
    if (payload.form) cleanPayload.form = payload.form;
    if (payload.person) cleanPayload.person = payload.person;
  }

  return apiCall<BuildWordResponse>('POST', '/api/morphology/build', {
    data: cleanPayload,
  });
}

export async function whyWrong(
  expected: string,
  actual: string,
  locale: string,
): Promise<WhyWrongResponse> {
  return apiCall<WhyWrongResponse>('POST', '/api/morphology/why-wrong', {
    data: {
      expected: normalizeBuryatH(expected.trim()),
      actual: normalizeBuryatH(actual.trim()),
      locale,
    },
  });
}
