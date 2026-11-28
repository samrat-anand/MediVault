import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealth } from '@/services/healthService';
import type { HealthCheckResult } from '@/types/api';

/**
 * Manages backend health-check polling/refresh and exposes loading,
 * connected, and failure states cleanly for UI components.
 */
export function useBackendHealth(): HealthCheckResult & {
  refresh: () => Promise<void>;
} {
  const [state, setState] = useState<HealthCheckResult>({
    state: 'loading',
    data: null,
    error: null,
    lastCheckedAt: null,
  });

  const checkHealth = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      state: 'loading',
      error: null,
    }));

    try {
      const data = await fetchBackendHealth();
      setState({
        state: 'connected',
        data,
        error: null,
        lastCheckedAt: new Date(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to connect to backend API.';
      setState({
        state: 'error',
        data: null,
        error: message,
        lastCheckedAt: new Date(),
      });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return {
    ...state,
    refresh: checkHealth,
  };
}
