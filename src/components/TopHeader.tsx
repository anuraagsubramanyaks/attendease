import { CalendarCheck, Menu, UserPlus } from 'lucide-react';
import { NavSection } from '../types';
import { formatDisplayDate, getTodayISO } from '../utils/dateUtils';

interface TopHeaderProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenAddStudent: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  students: 'Students',
  attendance: 'Mark Attendance',
  reports: 'Attendance Reports',
  settings: 'Settings',
};

export function TopHeader({
  activeSection,
  onOpenMobileMenu,
  onNavigate,
  onOpenAddStudent,
}: TopHeaderProps) {
  const todayLabel = formatDisplayDate(getTodayISO());

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">
            {SECTION_TITLES[activeSection]}
          </h1>
          <span
            aria-hidden="true"
            className="hidden text-slate-300 sm:inline"
          >
            ·
          </span>
          <span className="hidden text-xs font-medium text-slate-500 sm:inline whitespace-nowrap">
            {todayLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeSection === 'students' ? (
          <button
            type="button"
            onClick={onOpenAddStudent}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        ) : activeSection !== 'attendance' ? (
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Mark Attendance</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
