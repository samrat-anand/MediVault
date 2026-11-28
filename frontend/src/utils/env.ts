/**
 * Centralized environment configuration for the MediVault AI frontend.
 * All external base URLs must be sourced here rather than hardcoded across components.
 */

const DEFAULT_API_BASE_URL = 'http://localhost:8000';

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

export const env = {
  apiBaseUrl: normalizeBaseUrl(
    import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL,
  ),
  apiV1Prefix: '/api/v1',
  appName: 'MediVault AI',
  stageLabel: 'Stage 2 — Auth & Profiles',
} as const;
