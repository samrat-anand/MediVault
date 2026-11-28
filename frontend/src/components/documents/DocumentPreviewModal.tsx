import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { DocumentCategoryBadge } from '@/components/documents/DocumentCategoryIcon';
import { ApiClientError } from '@/services/apiClient';
import { fetchDocumentPreviewBlob } from '@/services/documentService';
import type { MedicalDocument } from '@/types/document';
import { formatDisplayDate, formatFileSize } from '@/utils/format';

interface DocumentPreviewModalProps {
  document: MedicalDocument | null;
  isDownloading: boolean;
  onClose: () => void;
  onDownload: (doc: MedicalDocument) => void;
  onEdit: (doc: MedicalDocument) => void;
  onDelete: (doc: MedicalDocument) => void;
}

export function DocumentPreviewModal({
  document,
  isDownloading,
  onClose,
  onDownload,
  onEdit,
  onDelete,
}: DocumentPreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!document) {
      return;
    }

    let active = true;
    let currentObjectUrl: string | null = null;

    async function loadPreview(docId: string) {
      setIsLoading(true);
      setError(null);
      setPreviewUrl(null);
      try {
        const blob = await fetchDocumentPreviewBlob(docId);
        currentObjectUrl = URL.createObjectURL(blob);
        if (active) {
          setPreviewUrl(currentObjectUrl);
        } else {
          URL.revokeObjectURL(currentObjectUrl);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Unable to load document preview.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadPreview(document.id);

    return () => {
      active = false;
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
      }
    };
  }, [document]);

  useEffect(() => {
    if (!document) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [document, onClose]);

  if (!document) {
    return null;
  }

  const isPdf = document.mime_type === 'application/pdf';
  const isImage =
    document.mime_type === 'image/jpeg' || document.mime_type === 'image/png';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-3 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="preview-modal-title"
                className="truncate text-base font-semibold text-ink"
              >
                {document.title}
              </h2>
              <DocumentCategoryBadge category={document.category} />
            </div>
            <p className="truncate text-xs text-ink-secondary">
              {document.original_filename} ·{' '}
              {formatFileSize(document.file_size)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onDownload(document)}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-accent-600" />
              <span>{isDownloading ? 'Saving...' : 'Download'}</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(document)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onDelete(document)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-4">
          <div className="flex min-h-[340px] items-center justify-center bg-canvas p-4 lg:col-span-3">
            {isLoading ? (
              <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
                <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
                <span>Loading secure preview...</span>
              </div>
            ) : error ? (
              <div className="max-w-md rounded-xl border border-rose-200 bg-rose-50 p-5 text-center text-sm text-rose-800">
                <AlertCircle className="mx-auto h-6 w-6 text-rose-600" />
                <p className="mt-2 font-medium">Preview unavailable</p>
                <p className="mt-1 text-xs">{error}</p>
              </div>
            ) : previewUrl && isPdf ? (
              <iframe
                src={previewUrl}
                title={document.title}
                className="h-[62vh] w-full rounded-lg border border-border bg-white"
              />
            ) : previewUrl && isImage ? (
              <img
                src={previewUrl}
                alt={document.title}
                className="max-h-[62vh] w-auto rounded-lg border border-border bg-white object-contain shadow-card"
              />
            ) : (
              <p className="text-sm text-ink-secondary">
                Preview is not available for this file format. Use Download to
                view locally.
              </p>
            )}
          </div>

          <aside className="border-t border-border bg-surface p-5 lg:border-t-0 lg:border-l">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Document Details
            </h3>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-ink-muted">Category</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {document.category}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Original Filename</dt>
                <dd className="mt-0.5 break-all font-medium text-ink">
                  {document.original_filename}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">File Type</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {document.mime_type}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Size</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formatFileSize(document.file_size)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Report Date</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formatDisplayDate(document.report_date)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Uploaded</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formatDisplayDate(document.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Notes</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-ink-secondary">
                  {document.description || 'No description provided.'}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}
