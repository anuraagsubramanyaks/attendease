import { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { AppSettings, AttendanceRecord, Student } from '../types';
import { computeStudentSummaries } from '../utils/attendanceMetrics';
import { ConfirmDialog } from './ConfirmDialog';

interface StudentsViewProps {
  students: Student[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
  onOpenAddModal: () => void;
  onOpenEditModal: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
}

export function StudentsView({
  students,
  attendance,
  settings,
  onOpenAddModal,
  onOpenEditModal,
  onDeleteStudent,
}: StudentsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [studentPendingDelete, setStudentPendingDelete] =
    useState<Student | null>(null);

  const studentSummaries = useMemo(
    () => computeStudentSummaries(students, attendance),
    [students, attendance]
  );

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(settings.departments);
    students.forEach((s) => depts.add(s.department));
    return Array.from(depts);
  }, [settings.departments, students]);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentSummaries.filter(({ student }) => {
      const matchesDept =
        departmentFilter === 'all' || student.department === departmentFilter;
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.usn.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [studentSummaries, searchQuery, departmentFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || departmentFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search by Name or USN */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or USN..."
              aria-label="Search students by name or USN"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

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

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDepartmentFilter('all');
              }}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap self-start sm:self-center"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
            Showing {filteredSummaries.length} of {students.length} students
          </span>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0 sm:hidden"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {students.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No students registered yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Add your first student with their name, USN, email, and department
              to start tracking attendance.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add First Student</span>
            </button>
          </div>
        ) : filteredSummaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No matching students found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try adjusting your search query or department filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDepartmentFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear Search & Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">USN</th>
                  <th className="px-4 py-3.5">Student Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Attendance</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSummaries.map(
                  ({ student, totalClasses, percentage }) => (
                    <tr
                      key={student.id}
                      className="transition-colors hover:bg-sky-50/40"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {student.usn}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                        {student.name}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {student.email}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {student.department}
                      </td>
                      <td className="px-4 py-3.5">
                        {totalClasses === 0 ? (
                          <span className="text-xs text-slate-400">
                            No classes
                          </span>
                        ) : (
                          <div className="flex items-center gap-2.5">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  percentage >= settings.minAttendanceThreshold
                                    ? 'bg-blue-600'
                                    : 'bg-amber-500'
                                }`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                              {percentage}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenEditModal(student)}
                            aria-label={`Edit ${student.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentPendingDelete(student)}
                            aria-label={`Delete ${student.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:border-red-200 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={studentPendingDelete !== null}
        title="Delete Student Record"
        message={
          studentPendingDelete
            ? `Are you sure you want to delete ${studentPendingDelete.name} (${studentPendingDelete.usn})? All attendance records associated with this student will also be permanently removed.`
            : ''
        }
        confirmLabel="Delete Student"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setStudentPendingDelete(null)}
        onConfirm={() => {
          if (studentPendingDelete) {
            onDeleteStudent(studentPendingDelete);
            setStudentPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
