import { Activity } from 'lucide-react';
import { PlaceholderModule } from '@/components/PlaceholderModule';

export function HealthTimelinePage() {
  return (
    <PlaceholderModule
      title="Health Timeline"
      description="Chronological medical history uniting lab results, clinical visits, diagnoses, and prescription milestones in one clear timeline."
      icon={Activity}
      capabilities={[
        {
          title: 'Chronological Event Stream',
          description:
            'Ordered view of medical reports, procedures, and doctor consultations.',
        },
        {
          title: 'Lab Trend Context',
          description:
            'Track key biomarkers and report summaries across historical visits.',
        },
        {
          title: 'Cross-Record Linking',
          description:
            'Jump directly from any timeline milestone to the underlying source report.',
        },
      ]}
    />
  );
}
