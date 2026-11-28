import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card } from '@/components/Card';
import { env } from '@/utils/env';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 shadow-card ring-1 ring-navy-700/20">
            <ShieldCheck className="h-6 w-6 text-accent-500" />
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-accent-600">
            {env.appName}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">{subtitle}</p>
        </div>

        <Card className="p-6 sm:p-7">{children}</Card>

        {footer && (
          <div className="text-center text-sm text-ink-secondary">{footer}</div>
        )}
      </div>
    </div>
  );
}
