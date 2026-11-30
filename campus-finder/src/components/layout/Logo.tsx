import { cn } from '../../lib/cn';

export function LogoMarca({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-brand-600" />
      <circle cx="14" cy="14" r="6.5" fill="none" stroke="white" strokeWidth="2.6" />
      <path d="M19 19l5.5 5.5" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ claro, className }: { claro?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMarca className="size-8" />
      <span className={cn('text-[17px] font-extrabold tracking-tight', claro ? 'text-white' : 'text-slate-900')}>
        Campus<span className={claro ? 'text-brand-200' : 'text-brand-600'}>Finder</span>
      </span>
    </span>
  );
}
