import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, Save, X } from 'lucide-react';
import { ApiClientError } from '@/services/apiClient';
import { updateDocumentMetadata } from '@/services/documentService';
import {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type MedicalDocument,
} from '@/types/document';

interface DocumentMetadataFormProps {
  document: MedicalDocument | null;
  onClose: () => void;
  onSaved: (updated: MedicalDocument) => void;
}

export function DocumentMetadataForm({
  document,
  onClose,
  onSaved,
}: DocumentMetadataFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>(
    DOCUMENT_CATEGORIES[0],
  );
  const [reportDate, setReportDate] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (document) {
      setTitle(document.title);
      setCategory(
        DOCUMENT_CATEGORIES.includes(document.category as DocumentCategory)
          ? (document.category as DocumentCategory)
          : DOCUMENT_CATEGORIES[6],
      );
      setReportDate(document.report_date ?? '');
      setDescription(document.description ?? '');
      setError(null);
    }
  }, [document]);

  useEffect(() => {
    if (!document) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [document, isSaving, onClose]);

  if (!document) {
    return null;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('Document title must be at least 2 characters long.');
      return;
    }

    if (reportDate) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (reportDate > todayIso) {
        setError('Report date cannot be in the future.');
        return;
      }
    }

    setIsSaving(true);
    try {
      const updated = await updateDocumentMetadata(document.id, {
        title: title.trim(),
        category,
        report_date: reportDate || null,
        description: description.trim() || null,
      });
      onSaved(updated);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update document metadata.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-doc-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface shadow-elevated">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2
              id="edit-doc-modal-title"
              className="text-base font-semibold text-ink"
            >
              Edit Document Details
            </h2>
            <p className="truncate text-xs text-ink-secondary">
              File: {document.original_filename}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close edit dialog"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="edit-doc-title"
              className="block text-sm font-medium text-ink"
            >
              Title
            </label>
            <input
              id="edit-doc-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-doc-category"
                className="block text-sm font-medium text-ink"
              >
                Category
              </label>
              <select
                id="edit-doc-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as DocumentCategory)
                }
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-doc-date"
                className="block text-sm font-medium text-ink"
              >
                Report date
              </label>
              <input
                id="edit-doc-date"
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-doc-description"
              className="block text-sm font-medium text-ink"
            >
              Description
            </label>
            <textarea
              id="edit-doc-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes about this medical record..."
              className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
