import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Loader2,
  Pencil,
  Phone,
  Save,
  ShieldAlert,
  UserCircle,
  X,
} from 'lucide-react';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { ApiClientError } from '@/services/apiClient';
import {
  fetchPatientProfile,
  updatePatientProfile,
} from '@/services/profileService';
import { BLOOD_GROUPS, type PatientProfile } from '@/types/profile';

interface ProfileFormValues {
  full_name: string;
  date_of_birth: string;
  phone_number: string;
  blood_group: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
}

function toFormValues(profile: PatientProfile): ProfileFormValues {
  return {
    full_name: profile.full_name,
    date_of_birth: profile.date_of_birth ?? '',
    phone_number: profile.phone_number ?? '',
    blood_group: profile.blood_group ?? '',
    emergency_contact_name: profile.emergency_contact_name ?? '',
    emergency_contact_phone: profile.emergency_contact_phone ?? '',
  };
}

function isValidPhone(value: string): boolean {
  if (!value.trim()) {
    return true;
  }
  if (!/^\+?[0-9\s\-()]{7,20}$/.test(value.trim())) {
    return false;
  }
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function ProfilePage() {
  const { setUserFullName } = useAuth();

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [form, setForm] = useState<ProfileFormValues>({
    full_name: '',
    date_of_birth: '',
    phone_number: '',
    blood_group: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchPatientProfile();
      setProfile(data);
      setForm(toFormValues(data));
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load your patient profile.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleStartEditing = () => {
    if (profile) {
      setForm(toFormValues(profile));
    }
    setError(null);
    setSuccessMessage(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (profile) {
      setForm(toFormValues(profile));
    }
    setError(null);
    setIsEditing(false);
  };

  const validateForm = (): string | null => {
    if (form.full_name.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (form.date_of_birth) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (form.date_of_birth > todayIso) {
        return 'Date of birth cannot be in the future.';
      }
      if (form.date_of_birth < '1900-01-01') {
        return 'Date of birth must be on or after 1900-01-01.';
      }
    }
    if (!isValidPhone(form.phone_number)) {
      return 'Phone number must contain 7 to 15 digits.';
    }
    if (
      form.emergency_contact_name.trim() &&
      form.emergency_contact_name.trim().length < 2
    ) {
      return 'Emergency contact name must be at least 2 characters.';
    }
    if (!isValidPhone(form.emergency_contact_phone)) {
      return 'Emergency contact phone must contain 7 to 15 digits.';
    }
    return null;
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updatePatientProfile({
        full_name: form.full_name.trim(),
        date_of_birth: form.date_of_birth || null,
        phone_number: form.phone_number.trim() || null,
        blood_group: form.blood_group || null,
        emergency_contact_name: form.emergency_contact_name.trim() || null,
        emergency_contact_phone: form.emergency_contact_phone.trim() || null,
      });

      setProfile(updated);
      setForm(toFormValues(updated));
      setUserFullName(updated.full_name);
      setIsEditing(false);
      setSuccessMessage('Patient profile updated successfully.');
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update patient profile.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Profile"
        description="Manage your personal identity details, blood group, and emergency contact information."
        badge={<StatusBadge tone="success">Active Account</StatusBadge>}
        actions={
          !isLoading &&
          profile &&
          !isEditing && (
            <button
              type="button"
              onClick={handleStartEditing}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          )
        }
      />

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <Card className="flex items-center justify-center p-12">
          <div className="flex items-center gap-2.5 text-sm text-ink-secondary">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <span>Loading patient profile...</span>
          </div>
        </Card>
      ) : !profile ? (
        <Card className="p-6">
          <p className="text-sm text-ink-secondary">
            Unable to display profile information right now.
          </p>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-3 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
          >
            Retry
          </button>
        </Card>
      ) : isEditing ? (
        <Card className="p-6">
          <form onSubmit={handleSave} noValidate className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-full-name"
                  className="block text-sm font-medium text-ink"
                >
                  Full name
                </label>
                <input
                  id="profile-full-name"
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-medium text-ink"
                >
                  Email address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full cursor-not-allowed rounded-lg border border-border bg-surface-muted px-3.5 py-2 text-sm text-ink-secondary"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-dob"
                  className="block text-sm font-medium text-ink"
                >
                  Date of birth
                </label>
                <input
                  id="profile-dob"
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      date_of_birth: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-blood-group"
                  className="block text-sm font-medium text-ink"
                >
                  Blood group
                </label>
                <select
                  id="profile-blood-group"
                  value={form.blood_group}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      blood_group: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value="">Not specified</option>
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-phone"
                  className="block text-sm font-medium text-ink"
                >
                  Phone number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={form.phone_number}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      phone_number: e.target.value,
                    }))
                  }
                  placeholder="+1 555 010 2030"
                  className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>

            <div className="border-t border-border pt-5">
              <h2 className="text-sm font-semibold text-ink">
                Emergency Contact
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-emergency-name"
                    className="block text-sm font-medium text-ink"
                  >
                    Contact name
                  </label>
                  <input
                    id="profile-emergency-name"
                    type="text"
                    value={form.emergency_contact_name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        emergency_contact_name: e.target.value,
                      }))
                    }
                    placeholder="Jordan Morgan"
                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-emergency-phone"
                    className="block text-sm font-medium text-ink"
                  >
                    Contact phone
                  </label>
                  <input
                    id="profile-emergency-phone"
                    type="tel"
                    value={form.emergency_contact_phone}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        emergency_contact_phone: e.target.value,
                      }))
                    }
                    placeholder="+1 555 019 8844"
                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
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
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center gap-3.5 border-b border-border pb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <UserCircle className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">
                  {profile.full_name}
                </h2>
                <p className="text-sm text-ink-secondary">{profile.email}</p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-canvas px-4 py-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Date of Birth
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {profile.date_of_birth || 'Not provided'}
                </dd>
              </div>
              <div className="rounded-lg bg-canvas px-4 py-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <Droplets className="h-3.5 w-3.5 text-accent-600" />
                  Blood Group
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {profile.blood_group || 'Not provided'}
                </dd>
              </div>
              <div className="rounded-lg bg-canvas px-4 py-3 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <Phone className="h-3.5 w-3.5 text-brand-600" />
                  Phone Number
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {profile.phone_number || 'Not provided'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2.5 border-b border-border pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Emergency Contact
                </h2>
                <p className="text-xs text-ink-muted">
                  Urgent care notification person
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-3">
              <div className="rounded-lg bg-canvas px-3.5 py-2.5">
                <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Contact Name
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {profile.emergency_contact_name || 'Not provided'}
                </dd>
              </div>
              <div className="rounded-lg bg-canvas px-3.5 py-2.5">
                <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Contact Phone
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {profile.emergency_contact_phone || 'Not provided'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
}
