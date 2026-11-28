export type BackendConnectionState = 'loading' | 'connected' | 'error';

export interface ApiHealthResponse {
  status: string;
  service: string;
  api_version: string;
  environment: string;
  timestamp: string;
  database: {
    configured: boolean;
  };
}

export interface HealthCheckResult {
  state: BackendConnectionState;
  data: ApiHealthResponse | null;
  error: string | null;
  lastCheckedAt: Date | null;
}
