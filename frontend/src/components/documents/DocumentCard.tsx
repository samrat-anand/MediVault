import { Calendar, Download, Eye, Pencil, Trash2 } from 'lucide-react';
import { Card } from '@/components/Card';
import {
  DocumentCategoryBadge,
  DocumentCategoryIcon,
} from '@/components/documents/DocumentCategoryIcon';
import type { MedicalDocument } from '@/types/document';
import { formatDisplayDate, formatFileSize } from '@/utils/format';

interface DocumentCardProps {
  document: MedicalDocument;
  isDownloading: boolean;
  onPreview: (doc: MedicalDocument) => void;
  onDownload: (doc: MedicalDocument) => void;
  onEdit: (doc: MedicalDocument) => void;
  onDelete: (doc: MedicalDocument) => void;
}

export function DocumentCard({
  document,
  isDownloading,
  onPreview,
  onDownload,
  onEdit,
  onDelete,
}: DocumentCardProps) {
  return (
    <Card className="p-4 transition-shadow hover:shadow-elevated sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <DocumentCategoryIcon category={document.category} />

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onPreview(document)}
                className="truncate text-left text-sm font-semibold text-ink hover:text-brand-600"
              >
                {document.title}
              </button>
              <DocumentCategoryBadge category={document.category} />
            </div>

            <p className="truncate text-xs text-ink-secondary">
              {document.original_filename} ·{' '}
              <span className="tabular-nums">
                {formatFileSize(document.file_size)}
              </span>
            </p>

            {document.description && (
              <p className="line-clamp-2 text-xs text-ink-secondary">
                {document.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-ink-muted">
              {document.report_date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-accent-600" />
                  Report date: {formatDisplayDate(document.report_date)}
                </span>
              )}
              <span>Uploaded: {formatDisplayDate(document.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
          <button
            type="button"
            onClick={() => onPreview(document)}
            title="Preview document"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            <Eye className="h-3.5 w-3.5 text-brand-600" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => onDownload(document)}
            disabled={isDownloading}
            title="Download original file"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-accent-600" />
            <span>{isDownloading ? 'Saving...' : 'Download'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(document)}
            title="Edit metadata"
            aria-label={`Edit ${document.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(document)}
            title="Delete document"
            aria-label={`Delete ${document.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </Card>
  );
}
