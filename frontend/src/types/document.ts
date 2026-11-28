export const DOCUMENT_CATEGORIES = [
  'Blood Test Reports',
  'Prescriptions',
  'X-Rays & Scans',
  'Discharge Summaries',
  'Consultation Reports',
  'Vaccination Records',
  'Other Medical Documents',
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const ALLOWED_DOCUMENT_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'] as const;
export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB default

export interface MedicalDocument {
  id: string;
  user_id: string;
  title: string;
  original_filename: string;
  category: DocumentCategory | string;
  mime_type: string;
  file_size: number;
  report_date: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentSummary {
  total_documents: number;
  categories_used: number;
  recent_documents_count: number;
}

export interface DocumentListResponse {
  items: MedicalDocument[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  summary: DocumentSummary;
}

export type DocumentSortField = 'created_at' | 'report_date';
export type DocumentSortOrder = 'desc' | 'asc';

export interface DocumentListParams {
  page?: number;
  page_size?: number;
  category?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: DocumentSortField;
  sort_order?: DocumentSortOrder;
}

export interface DocumentUploadInput {
  file: File;
  category: DocumentCategory;
  title?: string;
  report_date?: string;
  description?: string;
}

export interface DocumentUpdatePayload {
  title?: string;
  category?: DocumentCategory;
  report_date?: string | null;
  description?: string | null;
}
