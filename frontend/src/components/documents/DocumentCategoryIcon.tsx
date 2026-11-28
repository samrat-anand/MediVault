import {
  ClipboardList,
  FileHeart,
  FileText,
  FlaskConical,
  Pill,
  ScanLine,
  Syringe,
  type LucideIcon,
} from 'lucide-react';

interface CategoryVisual {
  icon: LucideIcon;
  badgeClass: string;
  iconBoxClass: string;
}

const CATEGORY_MAP: Record<string, CategoryVisual> = {
  'Blood Test Reports': {
    icon: FlaskConical,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    iconBoxClass: 'bg-rose-50 text-rose-600 border-rose-100',
  },
  Prescriptions: {
    icon: Pill,
    badgeClass: 'bg-brand-50 text-brand-700 border-brand-100',
    iconBoxClass: 'bg-brand-50 text-brand-600 border-brand-100',
  },
  'X-Rays & Scans': {
    icon: ScanLine,
    badgeClass: 'bg-accent-50 text-accent-700 border-accent-100',
    iconBoxClass: 'bg-accent-50 text-accent-600 border-accent-100',
  },
  'Discharge Summaries': {
    icon: FileHeart,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBoxClass: 'bg-amber-50 text-amber-600 border-amber-100',
  },
  'Consultation Reports': {
    icon: ClipboardList,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBoxClass: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  },
  'Vaccination Records': {
    icon: Syringe,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBoxClass: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  },
  'Other Medical Documents': {
    icon: FileText,
    badgeClass: 'bg-surface-muted text-ink-secondary border-border',
    iconBoxClass: 'bg-surface-muted text-ink-secondary border-border',
  },
};

export function DocumentCategoryIcon({
  category,
  size = 'md',
}: {
  category: string;
  size?: 'sm' | 'md';
}) {
  const visual = CATEGORY_MAP[category] ?? CATEGORY_MAP['Other Medical Documents'];
  const Icon = visual.icon;
  const boxClasses = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconClasses = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center border ${boxClasses} ${visual.iconBoxClass}`}
    >
      <Icon className={iconClasses} />
    </div>
  );
}

export function DocumentCategoryBadge({ category }: { category: string }) {
  const visual = CATEGORY_MAP[category] ?? CATEGORY_MAP['Other Medical Documents'];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${visual.badgeClass}`}
    >
      {category}
    </span>
  );
}
