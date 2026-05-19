'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Globe, Gauge, Radio, FlaskConical, Receipt, ShieldAlert,
  Zap, Cpu, Bell, Server, Map, BarChart3, Puzzle, Database,
  ClipboardList, ScrollText, Settings,
} from 'lucide-react';

type NavItem = { href: string; label: string; icon: React.ElementType };

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Operations',
    items: [
      { href: '/',          label: 'Command Center',       icon: LayoutDashboard },
      { href: '/grid',      label: 'National Grid',        icon: Globe },
      { href: '/meters',    label: 'Meter Operations',     icon: Gauge },
      { href: '/campaigns', label: 'Read Campaigns',       icon: Radio },
      { href: '/vee',       label: 'VEE Workbench',        icon: FlaskConical },
    ],
  },
  {
    label: 'Revenue & Finance',
    items: [
      { href: '/billing',   label: 'Billing Determinants', icon: Receipt },
      { href: '/revenue',   label: 'Revenue Protection',   icon: ShieldAlert },
      { href: '/energy',    label: 'Energy Balance',       icon: Zap },
    ],
  },
  {
    label: 'Field & Network',
    items: [
      { href: '/orders',    label: 'Service Orders',       icon: Cpu },
      { href: '/events',    label: 'Events & Alarms',      icon: Bell },
      { href: '/hes',       label: 'HES Gateway',          icon: Server },
      { href: '/gis',       label: 'Network Status Map',   icon: Map },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { href: '/reports',     label: 'Reports Center',    icon: BarChart3 },
      { href: '/integration', label: 'Integration Hub',   icon: Puzzle },
      { href: '/assets',      label: 'Asset Registry',    icon: Database },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/workqueue', label: 'Work Queue',           icon: ClipboardList },
      { href: '/audit',     label: 'Audit Trail',          icon: ScrollText },
      { href: '/admin',     label: 'System Admin',         icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-14 bottom-0 w-60 bg-slate-900 border-r border-slate-800 overflow-y-auto z-30 flex flex-col">
      <nav className="flex-1 px-2 py-3 space-y-5">
        {GROUPS.map(group => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5">
              <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest">
                {group.label}
              </span>
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || (href !== '/' && pathname.startsWith(href));
                return (
                  <Link
                    key={href}
                    href={href}
                    title={label}
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors group',
                      active
                        ? 'bg-blue-600/15 text-blue-400 border border-blue-500/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
                    )}
                  >
                    <Icon
                      size={14}
                      className={cn(
                        'shrink-0 transition-colors',
                        active ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                      )}
                    />
                    <span className="truncate">{label}</span>
                    {active && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-slate-800">
        <div className="flex items-center justify-between text-[10px] text-slate-700">
          <span>MDMS v2.4.1</span>
          <span>UAT Build</span>
        </div>
      </div>
    </aside>
  );
}
