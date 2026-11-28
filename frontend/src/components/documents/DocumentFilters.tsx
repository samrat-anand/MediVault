import { RotateCcw } from 'lucide-react';
import {
  DOCUMENT_CATEGORIES,
  type DocumentSortField,
  type DocumentSortOrder,
} from '@/types/document';

interface DocumentFiltersProps {
  category: string;
  dateFrom: string;
  dateTo: string;
  sortBy: DocumentSortField;
  sortOrder: DocumentSortOrder;
  onCategoryChange: (value: string) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onSortChange: (sortBy: DocumentSortField, sortOrder: DocumentSortOrder) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function DocumentFilters({
  category,
  dateFrom,
  dateTo,
  sortBy,
  sortOrder,
  onCategoryChange,
  onDateFromChange,
  onDateToChange,
  onSortChange,
  onReset,
  hasActiveFilters,
}: DocumentFiltersProps) {
  const sortValue = `${sortBy}:${sortOrder}`;

  const handleSortSelect = (value: string) => {
    const [field, order] = value.split(':') as [
      DocumentSortField,
      DocumentSortOrder,
    ];
    onSortChange(field, order);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <select
        value={category}
        onChange={(e) => onCategoryChange(e.target.value)}
        aria-label="Filter by category"
        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
      >
        <option value="">All Categories</option>
        {DOCUMENT_CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1.5">
        <label htmlFor="filter-date-from" className="text-xs text-ink-muted">
          From
        </label>
        <input
          id="filter-date-from"
          type="date"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          aria-label="Filter report date from"
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <label htmlFor="filter-date-to" className="text-xs text-ink-muted">
          To
        </label>
        <input
          id="filter-date-to"
          type="date"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          aria-label="Filter report date to"
          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      </div>

      <select
        value={sortValue}
        onChange={(e) => handleSortSelect(e.target.value)}
        aria-label="Sort documents"
        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
      >
        <option value="created_at:desc">Uploaded: Newest first</option>
        <option value="created_at:asc">Uploaded: Oldest first</option>
        <option value="report_date:desc">Report date: Newest first</option>
        <option value="report_date:asc">Report date: Oldest first</option>
      </select>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
