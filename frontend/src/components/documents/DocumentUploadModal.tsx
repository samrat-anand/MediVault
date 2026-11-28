import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  FileCheck2,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { ApiClientError } from '@/services/apiClient';
import { uploadDocument } from '@/services/documentService';
import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  DOCUMENT_CATEGORIES,
  MAX_UPLOAD_SIZE_BYTES,
  type DocumentCategory,
  type MedicalDocument,
} from '@/types/document';
import { formatFileSize } from '@/utils/format';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded: (document: MedicalDocument) => void;
}

function getFileExtension(filename: string): string {
  const dotIdx = filename.lastIndexOf('.');
  return dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : '';
}

function defaultTitleFromFilename(filename: string): string {
  const dotIdx = filename.lastIndexOf('.');
  const stem = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  return stem.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function DocumentUploadModal({
  isOpen,
  onClose,
  onUploaded,
}: DocumentUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>(
    DOCUMENT_CATEGORIES[0],
  );
  const [reportDate, setReportDate] = useState('');
  const [description, setDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setFile(null);
    setTitle('');
    setCategory(DOCUMENT_CATEGORIES[0]);
    setReportDate('');
    setDescription('');
    setIsDragging(false);
    setUploadProgress(0);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isUploading) {
        resetForm();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isUploading, onClose]);

  if (!isOpen) {
    return null;
  }

  const validateAndSelectFile = (candidate: File | null) => {
    setError(null);
    if (!candidate) {
      return;
    }

    const ext = getFileExtension(candidate.name);
    if (
      !ALLOWED_DOCUMENT_EXTENSIONS.includes(
        ext as (typeof ALLOWED_DOCUMENT_EXTENSIONS)[number],
      )
    ) {
      setError('Unsupported file format. Please select a PDF, JPG, JPEG, or PNG file.');
      return;
    }

    if (candidate.size <= 0) {
      setError('The selected file is empty (0 bytes).');
      return;
    }

    if (candidate.size > MAX_UPLOAD_SIZE_BYTES) {
      setError(
        `File is too large (${formatFileSize(candidate.size)}). Maximum allowed size is 10 MB.`,
      );
      return;
    }

    setFile(candidate);
    if (!title.trim()) {
      setTitle(defaultTitleFromFilename(candidate.name));
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer.files?.[0] ?? null;
    validateAndSelectFile(dropped);
  };

  const handleClose = () => {
    if (isUploading) {
      return;
    }
    resetForm();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!file) {
      setError('Please select a medical document file to upload.');
      return;
    }

    if (title.trim() && title.trim().length < 2) {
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

    setIsUploading(true);
    setUploadProgress(0);
    try {
      const created = await uploadDocument(
        {
          file,
          category,
          title: title.trim() || undefined,
          report_date: reportDate || undefined,
          description: description.trim() || undefined,
        },
        (percent) => setUploadProgress(percent),
      );
      resetForm();
      onUploaded(created);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to upload document. Please try again.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface shadow-elevated">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2
              id="upload-modal-title"
              className="text-base font-semibold text-ink"
            >
              Upload Medical Document
            </h2>
            <p className="text-xs text-ink-secondary">
              PDF, JPG, JPEG, or PNG up to 10 MB. Stored privately.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isUploading}
            aria-label="Close upload dialog"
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

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
              isDragging
                ? 'border-brand-500 bg-brand-50/70'
                : 'border-border-strong bg-canvas'
            }`}
          >
            <input
              ref={fileInputRef}
              id="document-file-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={(e) =>
                validateAndSelectFile(e.target.files?.[0] ?? null)
              }
              className="sr-only"
            />

            {file ? (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <p className="max-w-full truncate text-sm font-medium text-ink">
                  {file.name}
                </p>
                <p className="text-xs text-ink-secondary">
                  {formatFileSize(file.size)}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="mt-1 text-xs font-semibold text-brand-600 hover:text-navy-900 disabled:opacity-50"
                >
                  Choose a different file
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-ink">
                  Drag and drop your medical report here
                </p>
                <p className="text-xs text-ink-muted">
                  or browse from your device (PDF, JPG, JPEG, PNG · max 10 MB)
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  Browse Files
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="upload-doc-title"
              className="block text-sm font-medium text-ink"
            >
              Document title
            </label>
            <input
              id="upload-doc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Blood Count Report"
              className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="upload-doc-category"
                className="block text-sm font-medium text-ink"
              >
                Category
              </label>
              <select
                id="upload-doc-category"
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
                htmlFor="upload-doc-date"
                className="block text-sm font-medium text-ink"
              >
                Report date <span className="text-xs text-ink-muted">(optional)</span>
              </label>
              <input
                id="upload-doc-date"
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="upload-doc-description"
              className="block text-sm font-medium text-ink"
            >
              Notes / description{' '}
              <span className="text-xs text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="upload-doc-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional clinic name, physician, or personal notes..."
              className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          {isUploading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span>Uploading securely...</span>
                <span className="tabular-nums font-medium">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full bg-brand-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isUploading}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !file}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  <span>Upload Document</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
