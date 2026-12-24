import { apiCall } from './client';
import type {
  DataEnvelope,
  PaginatedResponse,
  Word,
} from '@/lib/api/types';

const RESOURCE_BUR = '/api/words/bur';

export interface GetBurWordsParams {
  page: number;
  perPage: number;
}

export function normalizeWordIdentifier(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export async function getBurWords(
  params: GetBurWordsParams,
): Promise<PaginatedResponse<Word>> {
  return apiCall<PaginatedResponse<Word>>('GET', RESOURCE_BUR, {
    params: { page: params.page, per_page: params.perPage },
  });
}

export async function getOneBurWord(slugOrId: string): Promise<Word> {
  const normalized = normalizeWordIdentifier(slugOrId);
  const body = await apiCall<DataEnvelope<Word>>(
    'GET',
    `${RESOURCE_BUR}/${encodeURIComponent(normalized)}`,
  );
  return body.data;
}
