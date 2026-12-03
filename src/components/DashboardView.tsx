import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Edit3,
  TrendingUp,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { AppSettings, AttendanceRecord, NavSection, Student } from '../types';
import {
  computeDailySessions,
  computeDashboardMetrics,
  computeDepartmentStats,
  computeStudentSummaries,
} from '../utils/attendanceMetrics';
import { formatRelativeTimestamp, formatShortDate } from '../utils/dateUtils';

interface DashboardViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  onNavigate: (section: NavSection) => void;
  onEditSessionDate: (date: string) => void;
}

export function DashboardView({
  students,
  attendance,
  settings,
  onNavigate,
  onEditSessionDate,
}: DashboardViewProps) {
  const metrics = computeDashboardMetrics(students, attendance);
  const dailySessions = computeDailySessions(students, attendance);
  const recentSessions = dailySessions.slice(0, 6);
  const departmentStats = computeDepartmentStats(students, attendance);
  const studentSummaries = computeStudentSummaries(students, attendance);

  const lowAttendanceStudents = studentSummaries
    .filter(
      (s) =>
        s.totalClasses > 0 && s.percentage < settings.minAttendanceThreshold
    )
    .sort((a, b) => a.percentage - b.percentage);

  const latestDateCaption = metrics.latestSessionDate
    ? `Session: ${formatShortDate(metrics.latestSessionDate)}`
    : 'No sessions recorded';

  return (
    <div className="space-y-6">
      {/* KPI Statistics Grid */}
      <section aria-label="Attendance Overview Statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {/* Total Students */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                Total Students
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Users className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {metrics.totalStudents}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across {departmentStats.length}{' '}
              {departmentStats.length === 1 ? 'department' : 'departments'}
            </p>
          </div>

          {/* Total Classes Conducted */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                Classes Conducted
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <CalendarDays className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {metrics.totalClassesConducted}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Recorded session dates
            </p>
          </div>

          {/* Present Students */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                Present Students
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <UserCheck className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {metrics.presentLatest}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">
              {latestDateCaption}
            </p>
          </div>

          {/* Absent Students */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                Absent Students
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <UserX className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-red-600 tabular-nums">
              {metrics.absentLatest}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">
              {latestDateCaption}
            </p>
          </div>

          {/* Overall Attendance Percentage */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-5 sm:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">
                Overall Attendance
              </span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                <TrendingUp className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {metrics.overallPercentage}%
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${metrics.overallPercentage}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600 tabular-nums">
              {metrics.totalPresentEntries} of {metrics.totalEntries} marks
              present
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Split: Recent Attendance Activity + Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Attendance Activity Table */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Attendance Activity
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Latest recorded daily attendance sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-2 py-1 whitespace-nowrap shrink-0"
            >
              <span>View All Reports</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CalendarDays className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No attendance sessions recorded yet
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Start taking daily attendance to see session history and
                attendance trends here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
              >
                Mark First Session
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Present</th>
                    <th className="px-4 py-3 text-right">Absent</th>
                    <th className="px-4 py-3">Attendance Rate</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentSessions.map((session) => (
                    <tr
                      key={session.date}
                      className="transition-colors hover:bg-sky-50/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900 tabular-nums">
                          {formatShortDate(session.date)}
                        </div>
                        {session.lastUpdated && (
                          <div className="text-xs text-slate-400">
                            Updated {formatRelativeTimestamp(session.lastUpdated)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium text-emerald-700 tabular-nums">
                        {session.presentCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-medium text-red-600 tabular-nums">
                        {session.absentCount}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                session.percentage >=
                                settings.minAttendanceThreshold
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${session.percentage}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            {session.percentage}%
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onEditSessionDate(session.date)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Department Overview & Threshold Watchlist */}
        <div className="space-y-6">
          {/* Department Attendance Breakdown */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                By Department
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('students')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1.5 py-0.5 whitespace-nowrap"
              >
                Manage Roster
              </button>
            </div>

            {departmentStats.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Add students to view department-level attendance statistics.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {departmentStats.map((dept) => (
                  <div key={dept.department}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-800">
                        {dept.department}
                      </span>
                      <span className="ml-2 shrink-0 font-mono font-semibold text-slate-700 tabular-nums">
                        {dept.totalRecords > 0 ? `${dept.percentage}%` : '—'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-sky-500 transition-all duration-300"
                        style={{
                          width: `${
                            dept.totalRecords > 0 ? dept.percentage : 0
                          }%`,
                        }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      {dept.studentCount}{' '}
                      {dept.studentCount === 1 ? 'student' : 'students'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Students Below Threshold */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Below {settings.minAttendanceThreshold}% Target
              </h2>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                {lowAttendanceStudents.length}
              </span>
            </div>

            {lowAttendanceStudents.length === 0 ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p className="text-xs leading-relaxed text-emerald-800">
                  All tracked students currently meet or exceed the{' '}
                  {settings.minAttendanceThreshold}% minimum attendance target.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {lowAttendanceStudents.slice(0, 4).map((item) => (
                  <li
                    key={item.student.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.student.name}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500">
                        {item.student.usn}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        {item.percentage}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
