import { apiCall } from './client';
import type { DataEnvelope } from './types';

export type DialectGroupSlug =
  | 'khori'
  | 'western'
  | 'aga'
  | 'selenga'
  | 'tunka_oka'
  | 'barguzin'
  | 'other';

export interface DialectGroupMeta {
  slug: DialectGroupSlug;
  name_ru: string;
  name_en: string;
  name_bur: string;
}

export interface VoiceAttribution {
  display_name: string;
  display_mode: 'name' | 'pseudonym' | 'none';
  district: string | null;
  district_name: string | null;
  label: string;
}

export interface DistrictSummary {
  slug: string;
  name: string;
  dialect_group: DialectGroupSlug;
  recordings_count: number;
  speakers_count: number | null;
  meets_speaker_threshold: boolean;
}

export interface VoiceClip {
  uuid: string;
  text: string | null;
  audio_url: string;
  duration_ms: number | null;
  created_at?: string | null;
  district?: string | null;
  district_name?: string | null;
  dialect_group?: DialectGroupSlug | null;
  voice: VoiceAttribution | null;
}

export interface SampleWord {
  text: string;
  districts_count: number;
  clips: VoiceClip[];
}

export interface SpeakerOfTheWeek {
  display_name: string;
  district: string | null;
  district_name: string | null;
  dialect_group: DialectGroupSlug | null;
  label: string;
  weekly_points: number;
  weekly_recordings: number;
}

export interface StarterWord {
  bur: string;
  ru: string;
  en: string;
}

export interface VoiceMapData {
  privacy_threshold: number;
  dialect_groups: DialectGroupMeta[];
  districts: DistrictSummary[];
  other_districts: {
    districts_count: number;
    speakers_count: number;
    recordings_count: number;
  };
  speaker_of_the_week: SpeakerOfTheWeek | null;
  sample_words: SampleWord[];
  starter_words: StarterWord[];
  totals: {
    recordings: number;
    consented_speakers: number;
    active_districts: number;
  };
}

export interface DistrictDetail {
  slug: string;
  name: string;
  dialect_group: DialectGroupSlug;
  dialect_group_meta: DialectGroupMeta;
  recordings_count: number;
  speakers_count: number | null;
  meets_speaker_threshold: boolean;
  privacy_threshold: number;
  clips: VoiceClip[];
}

export interface ContributeVoicePayload {
  file: Blob;
  filename: string;
  word_text: string;
  district: string;
  public_consent: boolean;
  display_name?: string;
  display_mode?: 'name' | 'pseudonym' | 'none';
  duration_ms?: number;
}

export interface ContributeVoiceResult {
  uuid: string;
  text: string;
  district: string;
  district_name: string;
  status: string;
  audio_url: string;
}

export async function getVoiceMap(): Promise<VoiceMapData> {
  const body = await apiCall<DataEnvelope<VoiceMapData>>('GET', '/api/voices/map');
  return body.data;
}

export async function getVoiceDistrict(slug: string): Promise<DistrictDetail> {
  const body = await apiCall<DataEnvelope<DistrictDetail>>(
    'GET',
    `/api/voices/districts/${encodeURIComponent(slug)}`,
  );
  return body.data;
}

export async function contributeVoiceSample(
  payload: ContributeVoicePayload,
): Promise<ContributeVoiceResult> {
  const form = new FormData();
  form.append('file', payload.file, payload.filename);
  form.append('word_text', payload.word_text);
  form.append('district', payload.district);
  form.append('public_consent', payload.public_consent ? '1' : '0');
  if (payload.display_name?.trim()) {
    form.append('display_name', payload.display_name.trim());
  }
  if (payload.display_mode) {
    form.append('display_mode', payload.display_mode);
  }
  if (payload.duration_ms !== undefined && Number.isFinite(payload.duration_ms)) {
    form.append('duration_ms', String(Math.round(payload.duration_ms)));
  }

  const body = await apiCall<DataEnvelope<ContributeVoiceResult>>(
    'POST',
    '/api/voices/contribute',
    { data: form },
  );
  return body.data;
}

export function filterDistrictsByDialect(
  districts: DistrictSummary[],
  dialect: DialectGroupSlug | 'all',
): DistrictSummary[] {
  if (dialect === 'all') return districts;
  return districts.filter((d) => d.dialect_group === dialect);
}

export function buildDistrictShareUrl(
  origin: string,
  locale: string,
  slug: string,
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/${locale}/voices?district=${encodeURIComponent(slug)}`;
}

export function dialectGroupLabel(
  meta: Pick<DialectGroupMeta, 'name_ru' | 'name_en' | 'name_bur'>,
  locale: string,
): string {
  if (locale === 'en') return meta.name_en;
  if (locale === 'bur') return meta.name_bur;
  return meta.name_ru;
}
