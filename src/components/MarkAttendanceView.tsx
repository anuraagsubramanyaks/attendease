import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCheck,
  Info,
  Save,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  NavSection,
  Student,
} from '../types';
import { formatDisplayDate, formatShortDate, getTodayISO } from '../utils/dateUtils';
import { ConfirmDialog } from './ConfirmDialog';

interface MarkAttendanceViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onSaveAttendance: (
    date: string,
    statusByStudentId: Record<string, AttendanceStatus>
  ) => void;
  onDeleteSession: (date: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function MarkAttendanceView({
  students,
  attendance,
  settings,
  selectedDate,
  onDateChange,
  onSaveAttendance,
  onDeleteSession,
  onNavigate,
}: MarkAttendanceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [dateError, setDateError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const recordedDates = useMemo(() => {
    const validIds = new Set(students.map((s) => s.id));
    return Array.from(
      new Set(
        attendance
          .filter((r) => validIds.has(r.studentId))
          .map((r) => r.date)
      )
    ).sort((a, b) => b.localeCompare(a));
  }, [attendance, students]);

  const existingRecordsForDate = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    if (!selectedDate) return map;
    for (const record of attendance) {
      if (record.date === selectedDate) {
        map.set(record.studentId, record.status);
      }
    }
    return map;
  }, [attendance, selectedDate]);

  const isEditingExisting = useMemo(() => {
    return students.some((s) => existingRecordsForDate.has(s.id));
  }, [students, existingRecordsForDate]);

  // Sync draft state when date, students, or saved attendance changes
  useEffect(() => {
    const nextDraft: Record<string, AttendanceStatus> = {};
    for (const student of students) {
      nextDraft[student.id] =
        existingRecordsForDate.get(student.id) ?? 'present';
    }
    setDraftStatuses(nextDraft);
  }, [students, existingRecordsForDate, selectedDate]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(settings.departments);
    students.forEach((s) => depts.add(s.department));
    return Array.from(depts);
  }, [settings.departments, students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      const matchesDept =
        departmentFilter === 'all' || student.department === departmentFilter;
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.usn.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [students, searchQuery, departmentFilter]);

  const sessionCounts = useMemo(() => {
    let present = 0;
    let absent = 0;
    for (const student of students) {
      const st = draftStatuses[student.id] ?? 'present';
      if (st === 'present') present += 1;
      else absent += 1;
    }
    const total = students.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, total, rate };
  }, [students, draftStatuses]);

  const hasUnsavedChanges = useMemo(() => {
    if (!isEditingExisting) return students.length > 0;
    return students.some(
      (s) => existingRecordsForDate.get(s.id) !== draftStatuses[s.id]
    );
  }, [isEditingExisting, students, existingRecordsForDate, draftStatuses]);

  const handleToggleStudent = (studentId: string, status: AttendanceStatus) => {
    setDraftStatuses((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleBulkMark = (status: AttendanceStatus) => {
    setDraftStatuses((prev) => {
      const next = { ...prev };
      for (const student of filteredStudents) {
        next[student.id] = status;
      }
      return next;
    });
  };

  const handleSave = () => {
    if (!selectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      setDateError('Please select a valid attendance date.');
      return;
    }
    setDateError('');
    onSaveAttendance(selectedDate, draftStatuses);
  };

  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <UserPlus className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          No students available to mark
        </h2>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Register students in the Students section first before taking daily
          attendance.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('students')}
          className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
        >
          Go to Students
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Date Selection & Session Mode Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div>
              <label
                htmlFor="attendance-date"
                className="block text-sm font-medium text-slate-700"
              >
                Session Date
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="relative">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="attendance-date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      onDateChange(e.target.value);
                      setDateError('');
                    }}
                    className={`rounded-lg border py-2 pr-3 pl-9 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      dateError
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                        : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDateChange(getTodayISO());
                    setDateError('');
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
                >
                  Today
                </button>
              </div>
              {dateError && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {dateError}
                </p>
              )}
            </div>

            {recordedDates.length > 0 && (
              <div>
                <label
                  htmlFor="recorded-session-select"
                  className="block text-sm font-medium text-slate-700"
                >
                  Jump to Recorded Date
                </label>
                <select
                  id="recorded-session-select"
                  value={
                    recordedDates.includes(selectedDate) ? selectedDate : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      onDateChange(e.target.value);
                      setDateError('');
                    }
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-52"
                >
                  <option value="">Select saved session...</option>
                  {recordedDates.map((d) => (
                    <option key={d} value={d}>
                      {formatShortDate(d)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Session Summary Metrics */}
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
            <div className="text-sm">
              <span className="text-slate-500">Present: </span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {sessionCounts.present}
              </span>
            </div>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <div className="text-sm">
              <span className="text-slate-500">Absent: </span>
              <span className="font-mono font-semibold text-red-600 tabular-nums">
                {sessionCounts.absent}
              </span>
            </div>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <div className="text-sm">
              <span className="text-slate-500">Rate: </span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {sessionCounts.rate}%
              </span>
            </div>
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
            isEditingExisting
              ? 'border-blue-200 bg-blue-50/70 text-blue-900'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              {isEditingExisting ? (
                <>
                  <strong>Editing existing session</strong> for{' '}
                  {formatDisplayDate(selectedDate)}. Saving updates these
                  records without creating duplicates.
                </>
              ) : (
                <>
                  <strong>New attendance sheet</strong> for{' '}
                  {selectedDate ? formatDisplayDate(selectedDate) : 'selected date'}
                  . Mark each student and click Save Attendance.
                </>
              )}
            </span>
          </div>

          {isEditingExisting && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded px-1.5 py-0.5 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter student by name or USN..."
              aria-label="Filter students"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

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
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleBulkMark('present')}
            disabled={filteredStudents.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark All Present</span>
          </button>
          <button
            type="button"
            onClick={() => handleBulkMark('absent')}
            disabled={filteredStudents.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-50 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            <span>Mark All Absent</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>
              {isEditingExisting ? 'Update Attendance' : 'Save Attendance'}
            </span>
          </button>
        </div>
      </div>

      {/* Attendance Marking Roster Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No students match your current filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDepartmentFilter('all');
              }}
              className="mt-3 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Show All Students
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">USN</th>
                  <th className="px-4 py-3.5">Student Name</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-5 py-3.5 text-right">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const currentStatus =
                    draftStatuses[student.id] ?? 'present';
                  const isPresent = currentStatus === 'present';

                  return (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-sky-50/30"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {student.usn}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {student.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {student.department}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div
                          role="group"
                          aria-label={`Attendance status for ${student.name}`}
                          className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-1"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStudent(student.id, 'present')
                            }
                            aria-pressed={isPresent}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap ${
                              isPresent
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Present</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleStudent(student.id, 'absent')
                            }
                            aria-pressed={!isPresent}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap ${
                              !isPresent
                                ? 'bg-red-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Absent</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Bottom Save Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <p className="text-xs text-slate-600 tabular-nums">
            {sessionCounts.total} students in roster ·{' '}
            <span className="font-semibold text-emerald-700">
              {sessionCounts.present} Present
            </span>{' '}
            ·{' '}
            <span className="font-semibold text-red-600">
              {sessionCounts.absent} Absent
            </span>
            {hasUnsavedChanges && isEditingExisting && (
              <span className="ml-2 font-medium text-blue-700">
                (Unsaved edits)
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>
              {isEditingExisting ? 'Update Attendance' : 'Save Attendance'}
            </span>
          </button>
        </div>
      </div>

      {/* Delete Session Confirmation */}
      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title="Delete Attendance Session"
        message={`Are you sure you want to remove all attendance records for ${formatDisplayDate(
          selectedDate
        )}? This action cannot be undone.`}
        confirmLabel="Delete Session"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          onDeleteSession(selectedDate);
          setConfirmDeleteOpen(false);
        }}
      />
    </div>
  );
}
