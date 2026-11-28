import { CalendarDays } from 'lucide-react';
import { PlaceholderModule } from '@/components/PlaceholderModule';

export function AppointmentsPage() {
  return (
    <PlaceholderModule
      title="Appointments"
      description="Manage upcoming consultations, specialist follow-ups, and diagnostic visits alongside relevant medical documents."
      icon={CalendarDays}
      capabilities={[
        {
          title: 'Visit Scheduling',
          description:
            'Track upcoming clinic visits, provider specialties, and locations.',
        },
        {
          title: 'Pre-Visit Preparation',
          description:
            'Attach relevant medical reports and questions ahead of each appointment.',
        },
        {
          title: 'Post-Visit Summaries',
          description:
            'Capture follow-up instructions and link newly issued prescriptions.',
        },
      ]}
    />
  );
}
