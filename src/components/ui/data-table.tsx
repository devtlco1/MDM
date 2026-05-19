'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  pageSize?: number;
  className?: string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string }>({
  columns, data, pageSize = 15, className, onRowClick, emptyMessage = 'No records found.',
}: DataTableProps<T>) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(data.length / pageSize);
  const rows = data.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="overflow-x-auto rounded-lg border border-slate-700/50">
        <table className="w-full text-sm min-w-max">
          <thead>
            <tr className="border-b border-slate-700/50 bg-slate-800/80 mdms-thead">
              {columns.map(col => (
                <th
                  key={col.key}
                  className={cn(
                    'text-left px-3 py-2 text-[10px] font-semibold text-slate-400 uppercase tracking-widest whitespace-nowrap',
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-600">
                    <Inbox size={28} strokeWidth={1.5} />
                    <span className="text-xs">{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : rows.map((row, i) => (
              <tr
                key={row.id}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b border-slate-700/20 transition-colors',
                  i % 2 === 0
                    ? 'bg-slate-800/20 mdms-row-even'
                    : 'bg-slate-800/35 mdms-row-odd',
                  onRowClick && 'cursor-pointer hover:bg-blue-500/5 hover:border-blue-500/10'
                )}
              >
                {columns.map(col => (
                  <td
                    key={col.key}
                    className={cn('px-3 py-2.5 text-slate-300 whitespace-nowrap', col.className)}
                  >
                    {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>
            Showing{' '}
            <span className="text-slate-300 font-medium">{page * pageSize + 1}–{Math.min((page + 1) * pageSize, data.length)}</span>
            {' '}of{' '}
            <span className="text-slate-300 font-medium">{data.length.toLocaleString()}</span>
            {' '}records
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1.5 rounded hover:bg-slate-700 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="px-2 tabular-nums">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page === totalPages - 1}
              className="p-1.5 rounded hover:bg-slate-700 disabled:opacity-30 transition-colors"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
