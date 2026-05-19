'use client';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: { value: number; label: string };
  className?: string;
  animate?: boolean;
}

export function KpiCard({
  title, value, subtitle, icon: Icon, iconColor = 'text-blue-400',
  trend, className, animate = true,
}: KpiCardProps) {
  const numericVal = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.]/g, ''));
  const isNumeric = !isNaN(numericVal) && typeof value === 'number';
  const [displayed, setDisplayed] = useState(isNumeric && animate ? 0 : value);

  useEffect(() => {
    if (!isNumeric || !animate) { setDisplayed(value); return; }
    const steps = 40;
    const increment = numericVal / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= numericVal) { setDisplayed(value); clearInterval(timer); }
      else setDisplayed(Math.floor(current));
    }, 1200 / steps);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const iconBg = iconColor.replace('text-', 'bg-').replace(/(-\d+)$/, '$1/10');

  return (
    <div className={cn(
      'bg-slate-800/60 border border-slate-700/50 rounded-lg p-4 flex flex-col gap-2.5',
      'hover:border-slate-600/60 transition-colors',
      className
    )}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest leading-tight">{title}</span>
        <div className={cn('p-1.5 rounded-md shrink-0', iconBg)}>
          <Icon size={13} className={iconColor} />
        </div>
      </div>

      <div className="text-[1.6rem] font-bold text-white leading-none tracking-tight">
        {typeof displayed === 'number' ? displayed.toLocaleString() : displayed}
      </div>

      <div className="flex items-center justify-between gap-2">
        {subtitle && <div className="text-[11px] text-slate-500 leading-tight">{subtitle}</div>}
        {trend && (
          <div className={cn(
            'text-[11px] flex items-center gap-0.5 font-medium shrink-0 ml-auto',
            trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'
          )}>
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
          </div>
        )}
      </div>
    </div>
  );
}
