import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Card } from '@/components/Card';

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-ink">Page Not Found</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        The requested MediVault AI route does not exist in this workspace.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Dashboard
      </Link>
    </Card>
  );
}
