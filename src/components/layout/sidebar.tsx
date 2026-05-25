'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MdmsBrandMark } from '@/components/ui/mdms-brand-mark';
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
      { href: '/',          label: 'Command Center',   icon: LayoutDashboard },
      { href: '/grid',      label: 'National Grid',    icon: Globe },
      { href: '/meters',    label: 'Meter Operations', icon: Gauge },
      { href: '/campaigns', label: 'Read Campaigns',   icon: Radio },
      { href: '/vee',       label: 'VEE Workbench',    icon: FlaskConical },
    ],
  },
  {
    label: 'Revenue & Finance',
    items: [
      { href: '/billing',   label: 'Billing Determinants', icon: Receipt },
      { href: '/revenue',   label: 'Revenue Protection',   icon: ShieldAlert },
      { href: '/energy',    label: 'Energy Balance',        icon: Zap },
    ],
  },
  {
    label: 'Field & Network',
    items: [
      { href: '/orders',    label: 'Service Orders',      icon: Cpu },
      { href: '/events',    label: 'Events & Alarms',     icon: Bell },
      { href: '/hes',       label: 'HES Gateway',         icon: Server },
      { href: '/gis',       label: 'Network Status Map',  icon: Map },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { href: '/reports',     label: 'Reports Center',  icon: BarChart3 },
      { href: '/integration', label: 'Integration Hub', icon: Puzzle },
      { href: '/assets',      label: 'Asset Registry',  icon: Database },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/workqueue', label: 'Work Queue',   icon: ClipboardList },
      { href: '/audit',     label: 'Audit Trail',  icon: ScrollText },
      { href: '/admin',     label: 'System Admin', icon: Settings },
    ],
  },
];

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'fixed left-0 top-14 bottom-0 w-60 overflow-y-auto z-30 flex flex-col mdms-sidebar transition-transform duration-200',
        'lg:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}
    >
      <div className="px-3 pt-3 pb-2 flex items-center gap-2.5 border-b border-slate-700/40 lg:hidden">
        <MdmsBrandMark size={28} />
        <div className="min-w-0 leading-none">
          <div className="text-xs font-semibold text-white truncate">Iraq National MDMS</div>
          <div className="text-[9px] text-slate-500 uppercase tracking-wider truncate">Ministry of Electricity</div>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-5">
        {GROUPS.map(group => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-widest mdms-nav-section">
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
                    onClick={onClose}
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium border',
                      active ? 'mdms-nav-active' : 'mdms-nav-item'
                    )}
                  >
                    <Icon
                      size={14}
                      className={cn('shrink-0', active ? 'mdms-icon-active' : 'mdms-icon-nav')}
                    />
                    <span className="truncate">{label}</span>
                    {active && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full mdms-nav-dot shrink-0" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-3 mdms-sidebar-footer">
        <div className="text-[10px] mdms-nav-section text-center">
          Ministry of Electricity · Iraq
        </div>
      </div>
    </aside>
  );
}
