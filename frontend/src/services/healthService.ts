import { apiClient } from '@/services/apiClient';
import type { ApiHealthResponse } from '@/types/api';
import { env } from '@/utils/env';

/**
 * Checks connectivity and status against the versioned backend health endpoint.
 */
export async function fetchBackendHealth(): Promise<ApiHealthResponse> {
  return apiClient.get<ApiHealthResponse>(`${env.apiV1Prefix}/health`);
}
