import { FileText } from 'lucide-react';
import { PlaceholderModule } from '@/components/PlaceholderModule';

export function MedicalRecordsPage() {
  return (
    <PlaceholderModule
      title="Medical Records"
      description="Centralized vault for uploading, organizing, and searching lab reports, prescriptions, imaging summaries, and discharge documents."
      icon={FileText}
      capabilities={[
        {
          title: 'Document Upload & Vault',
          description:
            'Secure PDF and image report ingestion with structured metadata tagging.',
        },
        {
          title: 'OCR & AI Extraction',
          description:
            'Automated extraction of test values, medications, dates, and clinician notes.',
        },
        {
          title: 'Clinical Search & Filtering',
          description:
            'Filter records by specialty, date range, facility, and document type.',
        },
      ]}
    />
  );
}
