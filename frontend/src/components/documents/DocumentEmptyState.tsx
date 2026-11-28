import { FilePlus2, FolderSearch, Upload } from 'lucide-react';
import { Card } from '@/components/Card';

interface DocumentEmptyStateProps {
  hasActiveFilters: boolean;
  onUploadClick: () => void;
  onResetFilters: () => void;
}

export function DocumentEmptyState({
  hasActiveFilters,
  onUploadClick,
  onResetFilters,
}: DocumentEmptyStateProps) {
  if (hasActiveFilters) {
    return (
      <Card className="p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-muted text-ink-muted">
          <FolderSearch className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-ink">
          No matching medical documents
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary">
          Try adjusting your search query, category filter, or report date range.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
        >
          Clear Filters
        </button>
      </Card>
    );
  }

  return (
    <Card className="p-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-600">
        <FilePlus2 className="h-7 w-7" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-ink">
        Your medical document vault is empty
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
        Upload your lab reports, prescriptions, imaging scans, or vaccination
        records as PDF, JPG, JPEG, or PNG files (up to 10 MB) to store them
        privately in one place.
      </p>
      <button
        type="button"
        onClick={onUploadClick}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-800"
      >
        <Upload className="h-4 w-4" />
        <span>Upload Document</span>
      </button>
    </Card>
  );
}
