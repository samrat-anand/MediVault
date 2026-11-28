import { Bell } from 'lucide-react';
import { PlaceholderModule } from '@/components/PlaceholderModule';

export function RemindersPage() {
  return (
    <PlaceholderModule
      title="Reminders"
      description="Stay on top of medication schedules, recurring lab tests, vaccination renewals, and upcoming clinical follow-ups."
      icon={Bell}
      capabilities={[
        {
          title: 'Medication Schedules',
          description:
            'Configurable dosage reminders derived from prescriptions or manual entry.',
        },
        {
          title: 'Follow-Up Alerts',
          description:
            'Timely notifications for recommended repeat tests and doctor check-ins.',
        },
        {
          title: 'Reminder History',
          description:
            'Track completed, snoozed, and upcoming health action items.',
        },
      ]}
    />
  );
}
