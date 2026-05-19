'use client';
import { cn } from '@/lib/utils';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function Select({ label, options, placeholder, className, ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-slate-400">{label}</label>}
      <select
        {...props}
        className={cn(
          'bg-slate-800 border border-slate-700 text-slate-300 rounded-md px-3 py-2 text-sm',
          'focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30',
          'disabled:opacity-50',
          className
        )}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({ label, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-slate-400">{label}</label>}
      <input
        {...props}
        className={cn(
          'bg-slate-800 border border-slate-700 text-slate-300 rounded-md px-3 py-2 text-sm',
          'focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30',
          'placeholder:text-slate-600',
          className
        )}
      />
    </div>
  );
}
