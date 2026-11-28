import type { LucideIcon } from 'lucide-react';
import { Clock, Layers } from 'lucide-react';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';

export interface PlannedCapability {
  title: string;
  description: string;
}

interface PlaceholderModuleProps {
  title: string;
  description: string;
  icon: LucideIcon;
  stageTag?: string;
  capabilities: PlannedCapability[];
}

/**
 * Consistent placeholder view for Stage 2+ MediVault AI modules.
 * Communicates planned capabilities clearly without simulating unbuilt features.
 */
export function PlaceholderModule({
  title,
  description,
  icon: Icon,
  stageTag = 'Planned — Future Stage',
  capabilities,
}: PlaceholderModuleProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={
          <StatusBadge tone="info">
            <Clock className="h-3 w-3" />
            {stageTag}
          </StatusBadge>
        }
      />

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-navy-900">
            <Icon className="h-6 w-6 text-brand-600" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink">
              Module Architecture Ready
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
              This route and navigation shell are established as part of Stage 1
              (Project Foundation &amp; Architecture). Domain workflows, data
              persistence, and AI capabilities for{' '}
              <span className="font-medium text-ink">{title}</span> will be
              implemented in upcoming stages.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
            <Layers className="h-3.5 w-3.5 text-accent-600" />
            Planned Scope for This Section
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-canvas p-4"
              >
                <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
