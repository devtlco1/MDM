import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  iconColor?: string;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, icon: Icon, iconColor = 'text-blue-400', children, className }: PageHeaderProps) {
  const iconBg = iconColor.replace('text-', 'bg-').replace(/(-\d+)$/, '$1/10');

  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between pb-5 mb-5 border-b border-slate-700/40', className)}>
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className={cn('p-2 rounded-lg border border-slate-700/50', iconBg)}>
            <Icon size={17} className={iconColor} />
          </div>
        )}
        <div>
          <h1 className="text-lg font-semibold text-white leading-tight">{title}</h1>
          {description && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>}
        </div>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{children}</div>
      )}
    </div>
  );
}
