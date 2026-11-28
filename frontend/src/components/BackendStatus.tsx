import { RefreshCw, Server, Wifi, WifiOff } from 'lucide-react';
import { Card } from '@/components/Card';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import type { HealthCheckResult } from '@/types/api';
import { env } from '@/utils/env';

interface BackendStatusProps {
  health: HealthCheckResult;
  onRefresh: () => void;
}

const STATE_CONFIG: Record<
  HealthCheckResult['state'],
  { label: string; tone: BadgeTone }
> = {
  loading: { label: 'Checking API...', tone: 'warning' },
  connected: { label: 'API Connected', tone: 'success' },
  error: { label: 'API Offline', tone: 'error' },
};

export function BackendStatusPill({ health, onRefresh }: BackendStatusProps) {
  const { label, tone } = STATE_CONFIG[health.state];

  return (
    <div className="flex items-center gap-2">
      <StatusBadge tone={tone} dot>
        {label}
      </StatusBadge>
      <button
        type="button"
        onClick={onRefresh}
        disabled={health.state === 'loading'}
        title="Re-check backend health"
        aria-label="Re-check backend health"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${health.state === 'loading' ? 'animate-spin' : ''}`}
        />
      </button>
    </div>
  );
}

export function BackendStatusCard({ health, onRefresh }: BackendStatusProps) {
  const { label, tone } = STATE_CONFIG[health.state];

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              health.state === 'connected'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : health.state === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            {health.state === 'error' ? (
              <WifiOff className="h-5 w-5" />
            ) : (
              <Wifi className="h-5 w-5" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-ink">
                Backend API Connectivity
              </h2>
              <StatusBadge tone={tone} dot>
                {label}
              </StatusBadge>
            </div>
            <p className="text-xs text-ink-secondary">
              Endpoint:{' '}
              <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-ink">
                {env.apiBaseUrl}
                {env.apiV1Prefix}/health
              </code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={health.state === 'loading'}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${health.state === 'loading' ? 'animate-spin' : ''}`}
          />
          Check Connection
        </button>
      </div>

      {health.state === 'connected' && health.data && (
        <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
          <div className="rounded-lg bg-canvas px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Service Status
            </dt>
            <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ink">
              <Server className="h-3.5 w-3.5 text-accent-600" />
              {health.data.service} ({health.data.status})
            </dd>
          </div>
          <div className="rounded-lg bg-canvas px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              API Version & Env
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-ink">
              {health.data.api_version} · {health.data.environment}
            </dd>
          </div>
          <div className="rounded-lg bg-canvas px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Last Verified
            </dt>
            <dd className="mt-0.5 text-sm font-medium tabular-nums text-ink">
              {health.lastCheckedAt
                ? health.lastCheckedAt.toLocaleTimeString()
                : 'Just now'}
            </dd>
          </div>
        </dl>
      )}

      {health.state === 'error' && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <span className="font-semibold">Connection failed:</span>{' '}
          {health.error || 'Ensure the FastAPI server is running and CORS allows this origin.'}
        </div>
      )}

      {health.state === 'loading' && (
        <div className="mt-4 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
          Contacting the MediVault AI FastAPI service...
        </div>
      )}
    </Card>
  );
}
