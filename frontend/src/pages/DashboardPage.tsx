import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarDays,
  FileText,
  FolderOpen,
  LogOut,
  UserCircle,
} from 'lucide-react';
import { BackendStatusCard } from '@/components/BackendStatus';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { fetchPatientProfile } from '@/services/profileService';
import type { HealthCheckResult } from '@/types/api';
import type { PatientProfile } from '@/types/profile';

interface OutletHealthContext {
  health: HealthCheckResult & { refresh: () => Promise<void> };
}

const MODULE_SHORTCUTS = [
  {
    title: 'Medical Records',
    description: 'Future document upload vault, categorization, and OCR extraction.',
    to: '/records',
    icon: FileText,
  },
  {
    title: 'Health Timeline',
    description: 'Future chronological history of diagnoses, labs, and prescriptions.',
    to: '/timeline',
    icon: Activity,
  },
  {
    title: 'Appointments',
    description: 'Future doctor visit scheduling and pre-visit record linking.',
    to: '/appointments',
    icon: CalendarDays,
  },
  {
    title: 'Reminders',
    description: 'Future medication, lab follow-up, and appointment alerts.',
    to: '/reminders',
    icon: Bell,
  },
];

export function DashboardPage() {
  const { health } = useOutletContext<OutletHealthContext>();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProfileSummary() {
      try {
        const data = await fetchPatientProfile();
        if (active) {
          setProfile(data);
        }
      } catch {
        // Profile summary is supplemental on the dashboard
      }
    }
    void loadProfileSummary();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString()
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name ?? 'Patient'}`}
        description="Your authenticated MediVault AI workspace. Manage your patient profile today while medical record ingestion and AI insights are prepared for upcoming stages."
        badge={<StatusBadge tone="success">Authenticated Session</StatusBadge>}
        actions={
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{isLoggingOut ? 'Signing out...' : 'Log out'}</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <FolderOpen className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Medical Records Vault
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Upload, organize, preview, and download your medical reports
                  securely. OCR extraction and AI health timeline analytics
                  will be introduced in upcoming stages.
                </p>
                <Link
                  to="/records"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-navy-900"
                >
                  <span>Open Medical Records</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <StatusBadge tone="success">Vault Active</StatusBadge>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <UserCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ink">Patient Profile</h2>
                <p className="text-xs text-ink-muted">{user?.email}</p>
              </div>
            </div>
          </div>

          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Member since</dt>
              <dd className="font-medium text-ink">{memberSince ?? '—'}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Blood group</dt>
              <dd className="font-medium text-ink">
                {profile?.blood_group ?? 'Not set'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Emergency contact</dt>
              <dd className="font-medium text-ink">
                {profile?.emergency_contact_name ?? 'Not set'}
              </dd>
            </div>
          </dl>

          <Link
            to="/profile"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-navy-900"
          >
            <span>Manage patient profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      <BackendStatusCard health={health} onRefresh={health.refresh} />

      <section aria-labelledby="modules-heading" className="space-y-3">
        <h2
          id="modules-heading"
          className="text-sm font-semibold uppercase tracking-wider text-ink-muted"
        >
          Planned Workspace Modules
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {MODULE_SHORTCUTS.map((module) => {
            const Icon = module.icon;
            return (
              <Link
                key={module.to}
                to={module.to}
                className="group block rounded-xl border border-border bg-surface p-5 shadow-card transition-all hover:border-brand-500/40 hover:shadow-elevated"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-ink group-hover:text-navy-900">
                        {module.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {module.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
