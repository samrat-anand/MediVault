import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { DeleteDocumentDialog } from '@/components/documents/DeleteDocumentDialog';
import { DocumentEmptyState } from '@/components/documents/DocumentEmptyState';
import { DocumentFilters } from '@/components/documents/DocumentFilters';
import { DocumentList } from '@/components/documents/DocumentList';
import { DocumentMetadataForm } from '@/components/documents/DocumentMetadataForm';
import { DocumentPreviewModal } from '@/components/documents/DocumentPreviewModal';
import { DocumentSearch } from '@/components/documents/DocumentSearch';
import { DocumentSummaryCards } from '@/components/documents/DocumentSummaryCards';
import { DocumentUploadModal } from '@/components/documents/DocumentUploadModal';
import { ApiClientError } from '@/services/apiClient';
import {
  downloadDocumentFile,
  listDocuments,
} from '@/services/documentService';
import type {
  DocumentListResponse,
  DocumentSortField,
  DocumentSortOrder,
  MedicalDocument,
} from '@/types/document';

const PAGE_SIZE = 10;

export function MedicalRecordsPage() {
  const [data, setData] = useState<DocumentListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<DocumentSortField>('created_at');
  const [sortOrder, setSortOrder] = useState<DocumentSortOrder>('desc');
  const [page, setPage] = useState(1);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<MedicalDocument | null>(null);
  const [editingDoc, setEditingDoc] = useState<MedicalDocument | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<MedicalDocument | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await listDocuments({
        page,
        page_size: PAGE_SIZE,
        category: category || undefined,
        search: debouncedSearch || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setData(response);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load your medical documents.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, category, debouncedSearch, dateFrom, dateTo, sortBy, sortOrder]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || category || dateFrom || dateTo,
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('');
    setDateFrom('');
    setDateTo('');
    setSortBy('created_at');
    setSortOrder('desc');
    setPage(1);
  };

  const handleDownload = async (doc: MedicalDocument) => {
    setDownloadingId(doc.id);
    setError(null);
    try {
      await downloadDocumentFile(doc.id, doc.original_filename);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to download document.',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleUploaded = (created: MedicalDocument) => {
    setUploadOpen(false);
    setFeedback(`"${created.title}" uploaded securely.`);
    setPage(1);
    void loadDocuments();
  };

  const handleMetadataSaved = (updated: MedicalDocument) => {
    setEditingDoc(null);
    if (previewDoc?.id === updated.id) {
      setPreviewDoc(updated);
    }
    setFeedback(`"${updated.title}" updated.`);
    void loadDocuments();
  };

  const handleDeleted = (deletedId: string) => {
    setDeletingDoc(null);
    if (previewDoc?.id === deletedId) {
      setPreviewDoc(null);
    }
    setFeedback('Medical document permanently deleted.');
    if (data && data.items.length === 1 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      void loadDocuments();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Records"
        description="Your medical documents are stored privately and accessible only from your authenticated account."
        badge={<StatusBadge tone="info">Private Vault</StatusBadge>}
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Document</span>
          </button>
        }
      />

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadDocuments()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {data && <DocumentSummaryCards summary={data.summary} />}

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <DocumentSearch value={searchInput} onChange={setSearchInput} />
          <DocumentFilters
            category={category}
            dateFrom={dateFrom}
            dateTo={dateTo}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onCategoryChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
            onDateFromChange={(value) => {
              setDateFrom(value);
              setPage(1);
            }}
            onDateToChange={(value) => {
              setDateTo(value);
              setPage(1);
            }}
            onSortChange={(nextField, nextOrder) => {
              setSortBy(nextField);
              setSortOrder(nextOrder);
              setPage(1);
            }}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </Card>

      {isLoading ? (
        <Card className="flex items-center justify-center p-12">
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <span>Loading your medical documents...</span>
          </div>
        </Card>
      ) : !data || data.items.length === 0 ? (
        <DocumentEmptyState
          hasActiveFilters={hasActiveFilters}
          onUploadClick={() => setUploadOpen(true)}
          onResetFilters={handleResetFilters}
        />
      ) : (
        <DocumentList
          documents={data.items}
          page={data.page}
          totalPages={data.total_pages}
          total={data.total}
          downloadingId={downloadingId}
          onPageChange={setPage}
          onPreview={setPreviewDoc}
          onDownload={(doc) => void handleDownload(doc)}
          onEdit={setEditingDoc}
          onDelete={setDeletingDoc}
        />
      )}

      <DocumentUploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={handleUploaded}
      />

      <DocumentPreviewModal
        document={previewDoc}
        isDownloading={downloadingId === previewDoc?.id}
        onClose={() => setPreviewDoc(null)}
        onDownload={(doc) => void handleDownload(doc)}
        onEdit={(doc) => setEditingDoc(doc)}
        onDelete={(doc) => setDeletingDoc(doc)}
      />

      <DocumentMetadataForm
        document={editingDoc}
        onClose={() => setEditingDoc(null)}
        onSaved={handleMetadataSaved}
      />

      <DeleteDocumentDialog
        document={deletingDoc}
        onClose={() => setDeletingDoc(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
