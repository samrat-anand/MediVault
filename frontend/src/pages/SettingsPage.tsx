import { Settings } from 'lucide-react';
import { Card } from '@/components/Card';
import { PlaceholderModule } from '@/components/PlaceholderModule';
import { env } from '@/utils/env';

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <PlaceholderModule
        title="Settings"
        description="Configure application preferences, notification channels, privacy controls, and account security."
        icon={Settings}
        capabilities={[
          {
            title: 'Notification Channels',
            description:
              'Control reminder lead times and preferred alert delivery methods.',
          },
          {
            title: 'Privacy & Data Controls',
            description:
              'Manage record export options, retention preferences, and access logs.',
          },
          {
            title: 'Security Preferences',
            description:
              'Future authentication, session management, and two-factor controls.',
        },
        ]}
      />

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-ink">
          Active Client Environment (Read-Only)
        </h2>
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-canvas px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Configured API Base URL
            </dt>
            <dd className="mt-0.5 font-mono text-xs text-ink">
              {env.apiBaseUrl}
            </dd>
          </div>
          <div className="rounded-lg bg-canvas px-3 py-2">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              API Prefix
            </dt>
            <dd className="mt-0.5 font-mono text-xs text-ink">
              {env.apiV1Prefix}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
