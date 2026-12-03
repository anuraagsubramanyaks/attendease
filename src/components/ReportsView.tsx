import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Search,
  X,
} from 'lucide-react';
import { AppSettings, AttendanceRecord, Student } from '../types';
import {
  computeDailySessions,
  computeStudentSummaries,
  escapeCsvCell,
} from '../utils/attendanceMetrics';
import { formatShortDate } from '../utils/dateUtils';

interface ReportsViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  onEditSessionDate: (date: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type ReportTab = 'summary' | 'history';

export function ReportsView({
  students,
  attendance,
  settings,
  onEditSessionDate,
  onNotify,
}: ReportsViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('summary');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const studentById = useMemo(() => {
    const map = new Map<string, Student>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const recordedDates = useMemo(() => {
    return Array.from(
      new Set(
        attendance
          .filter((r) => studentById.has(r.studentId))
          .map((r) => r.date)
      )
    ).sort((a, b) => b.localeCompare(a));
  }, [attendance, studentById]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(settings.departments);
    students.forEach((s) => depts.add(s.department));
    return Array.from(depts);
  }, [settings.departments, students]);

  const studentSummaries = useMemo(() => {
    const allSummaries = computeStudentSummaries(
      students,
      attendance,
      selectedDate || undefined
    );
    const q = searchQuery.trim().toLowerCase();
    return allSummaries.filter(({ student }) => {
      const matchesDept =
        departmentFilter === 'all' || student.department === departmentFilter;
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.usn.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [students, attendance, selectedDate, departmentFilter, searchQuery]);

  const historyEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendance
      .map((record) => {
        const student = studentById.get(record.studentId);
        if (!student) return null;
        return { record, student };
      })
      .filter(
        (item): item is { record: AttendanceRecord; student: Student } =>
          item !== null
      )
      .filter(({ record, student }) => {
        const matchesDate = !selectedDate || record.date === selectedDate;
        const matchesDept =
          departmentFilter === 'all' || student.department === departmentFilter;
        const matchesSearch =
          !q ||
          student.name.toLowerCase().includes(q) ||
          student.usn.toLowerCase().includes(q);
        return matchesDate && matchesDept && matchesSearch;
      })
      .sort((a, b) => {
        const dateCmp = b.record.date.localeCompare(a.record.date);
        if (dateCmp !== 0) return dateCmp;
        return a.student.usn.localeCompare(b.student.usn);
      });
  }, [attendance, studentById, selectedDate, departmentFilter, searchQuery]);

  const dailySessions = useMemo(
    () => computeDailySessions(students, attendance),
    [students, attendance]
  );

  const reportStats = useMemo(() => {
    const withClasses = studentSummaries.filter((s) => s.totalClasses > 0);
    const totalPresent = studentSummaries.reduce(
      (sum, s) => sum + s.presentCount,
      0
    );
    const totalAbsent = studentSummaries.reduce(
      (sum, s) => sum + s.absentCount,
      0
    );
    const totalMarks = totalPresent + totalAbsent;
    const avgRate =
      totalMarks > 0 ? Math.round((totalPresent / totalMarks) * 100) : 0;
    const meetingTarget = withClasses.filter(
      (s) => s.percentage >= settings.minAttendanceThreshold
    ).length;
    const belowTarget = withClasses.filter(
      (s) => s.percentage < settings.minAttendanceThreshold
    ).length;

    return {
      totalPresent,
      totalAbsent,
      avgRate,
      meetingTarget,
      belowTarget,
    };
  }, [studentSummaries, settings.minAttendanceThreshold]);

  const hasActiveFilters =
    selectedDate !== '' ||
    departmentFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleExportCsv = () => {
    if (activeTab === 'summary') {
      if (studentSummaries.length === 0) {
        onNotify('info', 'No data to export', 'Adjust filters or add students first.');
        return;
      }
      const header = [
        'USN',
        'Student Name',
        'Department',
        'Present',
        'Absent',
        'Total Classes',
        'Attendance %',
        'Status',
      ];
      const rows = studentSummaries.map((item) => {
        const statusLabel =
          item.totalClasses === 0
            ? 'No Data'
            : item.percentage >= settings.minAttendanceThreshold
            ? 'On Track'
            : 'Below Target';
        return [
          escapeCsvCell(item.student.usn),
          escapeCsvCell(item.student.name),
          escapeCsvCell(item.student.department),
          escapeCsvCell(item.presentCount),
          escapeCsvCell(item.absentCount),
          escapeCsvCell(item.totalClasses),
          escapeCsvCell(`${item.percentage}%`),
          escapeCsvCell(statusLabel),
        ].join(',');
      });
      downloadCsv(
        [header.join(','), ...rows].join('\n'),
        `attendease-summary-${selectedDate || 'all-dates'}.csv`
      );
      onNotify('success', 'CSV Report Exported', 'Student summary downloaded.');
    } else {
      if (historyEntries.length === 0) {
        onNotify('info', 'No records to export', 'Adjust filters or mark attendance first.');
        return;
      }
      const header = ['Date', 'USN', 'Student Name', 'Department', 'Status'];
      const rows = historyEntries.map(({ record, student }) =>
        [
          escapeCsvCell(record.date),
          escapeCsvCell(student.usn),
          escapeCsvCell(student.name),
          escapeCsvCell(student.department),
          escapeCsvCell(record.status === 'present' ? 'Present' : 'Absent'),
        ].join(',')
      );
      downloadCsv(
        [header.join(','), ...rows].join('\n'),
        `attendease-history-${selectedDate || 'all-dates'}.csv`
      );
      onNotify('success', 'CSV History Exported', 'Attendance history downloaded.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter & Export Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {/* Date Filter */}
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Filter by date"
                className="rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 font-mono text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Quick Recorded Dates Dropdown */}
            {recordedDates.length > 0 && (
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Select recorded session date"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Recorded Dates ({recordedDates.length})</option>
                {recordedDates.map((date) => (
                  <option key={date} value={date}>
                    {formatShortDate(date)}
                  </option>
                ))}
              </select>
            )}

            {/* Department Filter */}
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All Departments</option>
              {availableDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            {/* Student Search */}
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or USN..."
                aria-label="Search student or USN"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate('');
                  setDepartmentFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Report Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Filtered Present Marks
          </p>
          <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
            {reportStats.totalPresent}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Filtered Absent Marks
          </p>
          <p className="mt-1.5 font-mono text-xl font-bold text-red-600 tabular-nums">
            {reportStats.totalAbsent}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Average Attendance
          </p>
          <p className="mt-1.5 font-mono text-xl font-bold text-blue-700 tabular-nums">
            {reportStats.avgRate}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Target Compliance ({settings.minAttendanceThreshold}%)
          </p>
          <p className="mt-1.5 font-mono text-sm font-semibold text-slate-800 tabular-nums">
            <span className="text-emerald-700">
              {reportStats.meetingTarget} On Track
            </span>{' '}
            ·{' '}
            <span className="text-amber-700">
              {reportStats.belowTarget} Below
            </span>
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'summary'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student Attendance Summary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Attendance History ({historyEntries.length})
          </button>
        </div>

        {selectedDate && (
          <button
            type="button"
            onClick={() => onEditSessionDate(selectedDate)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit {formatShortDate(selectedDate)} Session</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'summary' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {studentSummaries.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <FileSpreadsheet className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No student summary data matches your filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing filters or adding students to view attendance
                statistics.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="px-5 py-3.5">USN</th>
                    <th className="px-4 py-3.5">Student Name</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5 text-right">Present</th>
                    <th className="px-4 py-3.5 text-right">Absent</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5">Attendance Percentage</th>
                    <th className="px-5 py-3.5 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentSummaries.map((item) => {
                    const hasData = item.totalClasses > 0;
                    const meetsTarget =
                      item.percentage >= settings.minAttendanceThreshold;
                    return (
                      <tr
                        key={item.student.id}
                        className="transition-colors hover:bg-sky-50/40"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {item.student.usn}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                          {item.student.name}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                          {item.student.department}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-medium text-emerald-700 tabular-nums">
                          {item.presentCount}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-medium text-red-600 tabular-nums">
                          {item.absentCount}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                          {item.totalClasses}
                        </td>
                        <td className="px-4 py-3.5">
                          {!hasData ? (
                            <span className="text-xs text-slate-400">
                              No classes
                            </span>
                          ) : (
                            <div className="flex items-center gap-3">
                              <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    meetsTarget
                                      ? 'bg-blue-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${item.percentage}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                                {item.percentage}%
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {!hasData ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : meetsTarget ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>On Track</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Below Target</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Date-level Quick Session Summary Strip */}
          {dailySessions.length > 0 && !selectedDate && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recorded Class Sessions ({dailySessions.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Present</th>
                      <th className="px-4 py-3 text-right">Absent</th>
                      <th className="px-4 py-3">Session Rate</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailySessions.map((session) => (
                      <tr
                        key={session.date}
                        className="transition-colors hover:bg-sky-50/40"
                      >
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                          {formatShortDate(session.date)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-emerald-700 tabular-nums">
                          {session.presentCount}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-red-600 tabular-nums">
                          {session.absentCount}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-blue-600"
                                style={{ width: `${session.percentage}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                              {session.percentage}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDate(session.date)}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                            >
                              Filter Date
                            </button>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => onEditSessionDate(session.date)}
                              className="text-xs font-medium text-slate-700 hover:text-blue-700 whitespace-nowrap"
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detailed Individual Attendance History Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Detailed Attendance Log
              </h2>
            </div>

            {historyEntries.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-900">
                  No attendance history entries found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedDate
                    ? `No attendance was recorded on ${formatShortDate(
                        selectedDate
                      )}.`
                    : 'Mark attendance for a session to populate the history log.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-4 py-3.5">USN</th>
                      <th className="px-4 py-3.5">Student Name</th>
                      <th className="px-4 py-3.5">Department</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Session</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyEntries.map(({ record, student }) => {
                      const isPresent = record.status === 'present';
                      return (
                        <tr
                          key={record.id}
                          className="transition-colors hover:bg-sky-50/40"
                        >
                          <td className="px-5 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                            {formatShortDate(record.date)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {student.usn}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                            {student.name}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {student.department}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isPresent ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Present</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                                <X className="h-3.5 w-3.5" />
                                <span>Absent</span>
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onEditSessionDate(record.date)}
                              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                            >
                              Edit Date
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
