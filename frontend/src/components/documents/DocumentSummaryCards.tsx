import { Clock, FileText, FolderKanban } from 'lucide-react';
import { Card } from '@/components/Card';
import type { DocumentSummary } from '@/types/document';

interface DocumentSummaryCardsProps {
  summary: DocumentSummary;
}

export function DocumentSummaryCards({ summary }: DocumentSummaryCardsProps) {
  const items = [
    {
      label: 'Total Documents',
      value: summary.total_documents,
      hint: 'Stored in your private vault',
      icon: FileText,
      iconClass: 'bg-brand-50 text-brand-600',
    },
    {
      label: 'Active Categories',
      value: summary.categories_used,
      hint: 'Categories with records',
      icon: FolderKanban,
      iconClass: 'bg-accent-50 text-accent-600',
    },
    {
      label: 'Uploaded (Last 7 Days)',
      value: summary.recent_documents_count,
      hint: 'Recently added reports',
      icon: Clock,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">{item.hint}</p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
