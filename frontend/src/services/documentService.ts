import { apiClient } from '@/services/apiClient';
import type { MessageResponse } from '@/types/auth';
import type {
  DocumentListParams,
  DocumentListResponse,
  DocumentUpdatePayload,
  DocumentUploadInput,
  MedicalDocument,
} from '@/types/document';
import { env } from '@/utils/env';

const DOCUMENTS_PREFIX = `${env.apiV1Prefix}/documents`;

export async function listDocuments(
  params: DocumentListParams = {},
): Promise<DocumentListResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.page_size) query.set('page_size', String(params.page_size));
  if (params.category) query.set('category', params.category);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.date_from) query.set('date_from', params.date_from);
  if (params.date_to) query.set('date_to', params.date_to);
  if (params.sort_by) query.set('sort_by', params.sort_by);
  if (params.sort_order) query.set('sort_order', params.sort_order);

  const qs = query.toString();
  const path = qs ? `${DOCUMENTS_PREFIX}?${qs}` : DOCUMENTS_PREFIX;
  return apiClient.get<DocumentListResponse>(path);
}

export async function getDocument(documentId: string): Promise<MedicalDocument> {
  return apiClient.get<MedicalDocument>(`${DOCUMENTS_PREFIX}/${documentId}`);
}

export async function uploadDocument(
  input: DocumentUploadInput,
  onProgress?: (percent: number) => void,
): Promise<MedicalDocument> {
  const formData = new FormData();
  formData.append('file', input.file);
  formData.append('category', input.category);
  if (input.title?.trim()) {
    formData.append('title', input.title.trim());
  }
  if (input.report_date) {
    formData.append('report_date', input.report_date);
  }
  if (input.description?.trim()) {
    formData.append('description', input.description.trim());
  }

  return apiClient.uploadMultipart<MedicalDocument>(
    `${DOCUMENTS_PREFIX}/upload`,
    formData,
    onProgress,
  );
}

export async function updateDocumentMetadata(
  documentId: string,
  payload: DocumentUpdatePayload,
): Promise<MedicalDocument> {
  return apiClient.patch<MedicalDocument>(
    `${DOCUMENTS_PREFIX}/${documentId}`,
    payload,
  );
}

export async function deleteDocument(
  documentId: string,
): Promise<MessageResponse> {
  return apiClient.delete<MessageResponse>(`${DOCUMENTS_PREFIX}/${documentId}`);
}

export async function fetchDocumentPreviewBlob(documentId: string): Promise<Blob> {
  return apiClient.fetchBlob(`${DOCUMENTS_PREFIX}/${documentId}/preview`);
}

export async function downloadDocumentFile(
  documentId: string,
  filename: string,
): Promise<void> {
  const blob = await apiClient.fetchBlob(`${DOCUMENTS_PREFIX}/${documentId}/download`);
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
