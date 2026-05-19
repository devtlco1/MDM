'use client';
import { cn, statusColor, severityColor } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'status' | 'severity' | 'default';
  className?: string;
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  const str = String(children);
  const colorClass =
    variant === 'status' ? statusColor(str) :
    variant === 'severity' ? severityColor(str) :
    'text-slate-300 bg-slate-700/50 border-slate-600/30';

  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
      colorClass,
      className
    )}>
      {children}
    </span>
  );
}
