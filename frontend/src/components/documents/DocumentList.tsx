import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DocumentCard } from '@/components/documents/DocumentCard';
import type { MedicalDocument } from '@/types/document';

interface DocumentListProps {
  documents: MedicalDocument[];
  page: number;
  totalPages: number;
  total: number;
  downloadingId: string | null;
  onPageChange: (nextPage: number) => void;
  onPreview: (doc: MedicalDocument) => void;
  onDownload: (doc: MedicalDocument) => void;
  onEdit: (doc: MedicalDocument) => void;
  onDelete: (doc: MedicalDocument) => void;
}

export function DocumentList({
  documents,
  page,
  totalPages,
  total,
  downloadingId,
  onPageChange,
  onPreview,
  onDownload,
  onEdit,
  onDelete,
}: DocumentListProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {documents.map((doc) => (
          <DocumentCard
            key={doc.id}
            document={doc}
            isDownloading={downloadingId === doc.id}
            onPreview={onPreview}
            onDownload={onDownload}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
          <p className="text-xs text-ink-secondary">
            Showing page <span className="font-semibold text-ink">{page}</span>{' '}
            of <span className="font-semibold text-ink">{totalPages}</span> (
            {total} matching {total === 1 ? 'document' : 'documents'})
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
