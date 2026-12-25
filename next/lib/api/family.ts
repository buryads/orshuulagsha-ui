import { apiCall, resolveApiUrl } from './client';
import { getAuthToken } from './cookies';

export type FamilyRecordingStatus = 'pending' | 'reviewed' | 'archived';

export interface FamilyPrompt {
  id: number;
  slug: string;
  title_ru: string;
  title_en: string;
  title_bur: string;
  hint_ru: string | null;
  hint_en: string | null;
  hint_bur: string | null;
  week_order: number;
}

export interface FamilyPromptsResponse {
  current_week_prompt: FamilyPrompt | null;
  prompts: FamilyPrompt[];
  districts: Record<string, string>;
}

export interface FamilyRecording {
  uuid: string;
  prompt_id: number | null;
  prompt: FamilyPrompt | null;
  custom_prompt: string | null;
  audio_path: string;
  mime: string;
  size_bytes: number;
  duration_ms: number | null;
  speaker_label: string;
  district: string | null;
  district_label: string | null;
  speaker_consent_at: string;
  public_consent: boolean;
  public_eligible: boolean;
  status: FamilyRecordingStatus;
  dialect_tag: string | null;
  transcript_bur: string | null;
  transcript_ru: string | null;
  expert_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadFamilyRecordingArgs {
  file: Blob;
  filename: string;
  speakerLabel: string;
  speakerConsent: boolean;
  publicConsent: boolean;
  promptId?: number | null;
  customPrompt?: string | null;
  district?: string | null;
  durationMs?: number;
}

export interface StudioFamilyQueueResponse {
  data: FamilyRecording[];
  meta: {
    counts: {
      pending: number;
      reviewed: number;
      archived: number;
    };
  };
}

export interface ReviewFamilyRecordingPayload {
  dialect_tag?: string | null;
  transcript_bur?: string | null;
  transcript_ru?: string | null;
  expert_note?: string | null;
  status?: FamilyRecordingStatus;
}

export function localizedPromptTitle(prompt: FamilyPrompt, locale: string): string {
  if (locale === 'bur') return prompt.title_bur || prompt.title_ru;
  if (locale === 'en') return prompt.title_en || prompt.title_ru;
  return prompt.title_ru;
}

export function localizedPromptHint(prompt: FamilyPrompt, locale: string): string | null {
  if (locale === 'bur') return prompt.hint_bur || prompt.hint_ru;
  if (locale === 'en') return prompt.hint_en || prompt.hint_ru;
  return prompt.hint_ru;
}

export async function getFamilyPrompts(): Promise<FamilyPromptsResponse> {
  const res = await apiCall<{ data: FamilyPromptsResponse }>('GET', '/api/family/prompts');
  return res.data;
}

export async function getFamilyRecordings(): Promise<FamilyRecording[]> {
  const res = await apiCall<{ data: FamilyRecording[] }>('GET', '/api/family/recordings');
  return res.data;
}

export async function uploadFamilyRecording(
  args: UploadFamilyRecordingArgs,
): Promise<FamilyRecording> {
  const form = new FormData();
  form.append('file', args.file, args.filename);
  form.append('speaker_label', args.speakerLabel.trim());
  form.append('speaker_consent', args.speakerConsent ? '1' : '0');
  form.append('public_consent', args.publicConsent ? '1' : '0');
  if (args.promptId != null) form.append('prompt_id', String(args.promptId));
  if (args.customPrompt?.trim()) form.append('custom_prompt', args.customPrompt.trim());
  if (args.district) form.append('district', args.district);
  if (args.durationMs != null && args.durationMs > 0) {
    form.append('duration_ms', String(Math.round(args.durationMs)));
  }

  const res = await apiCall<{ data: FamilyRecording }>('POST', '/api/family/recordings', {
    data: form,
  });
  return res.data;
}

export async function updateFamilyRecording(
  uuid: string,
  patch: { public_consent?: boolean; speaker_label?: string; district?: string | null },
): Promise<FamilyRecording> {
  const res = await apiCall<{ data: FamilyRecording }>(
    'PATCH',
    `/api/family/recordings/${encodeURIComponent(uuid)}`,
    { data: patch },
  );
  return res.data;
}

export async function deleteFamilyRecording(uuid: string): Promise<void> {
  await apiCall('DELETE', `/api/family/recordings/${encodeURIComponent(uuid)}`);
}

export async function fetchFamilyAudioBlobUrl(audioPath: string): Promise<string> {
  const url = resolveApiUrl(audioPath);
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (!response.ok) {
    throw new Error(`Audio stream failed (${response.status})`);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export async function getStudioFamilyRecordings(
  status: FamilyRecordingStatus | 'all' = 'pending',
): Promise<StudioFamilyQueueResponse> {
  return apiCall<StudioFamilyQueueResponse>('GET', '/api/studio/family-recordings', {
    params: { status },
  });
}

export async function reviewStudioFamilyRecording(
  uuid: string,
  payload: ReviewFamilyRecordingPayload,
): Promise<FamilyRecording> {
  const res = await apiCall<{ data: FamilyRecording }>(
    'POST',
    `/api/studio/family-recordings/${encodeURIComponent(uuid)}/review`,
    { data: payload },
  );
  return res.data;
}
