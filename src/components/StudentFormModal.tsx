import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Student } from '../types';

interface StudentFormModalProps {
  isOpen: boolean;
  editingStudent: Student | null;
  departments: string[];
  existingStudents: Student[];
  onClose: () => void;
  onSave: (data: {
    name: string;
    usn: string;
    email: string;
    department: string;
  }) => void;
}

interface FormErrors {
  name?: string;
  usn?: string;
  email?: string;
  department?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function StudentFormModal({
  isOpen,
  editingStudent,
  departments,
  existingStudents,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const [name, setName] = useState('');
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingStudent) {
      setName(editingStudent.name);
      setUsn(editingStudent.usn);
      setEmail(editingStudent.email);
      setDepartment(editingStudent.department);
    } else {
      setName('');
      setUsn('');
      setEmail('');
      setDepartment(departments[0] ?? '');
    }
    setErrors({});
  }, [isOpen, editingStudent, departments]);

  if (!isOpen) return null;

  const availableDepartments = Array.from(
    new Set([
      ...departments,
      ...(editingStudent?.department ? [editingStudent.department] : []),
    ])
  );

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedUsn = usn.trim().toUpperCase();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      nextErrors.name = 'Student name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }

    if (!trimmedUsn) {
      nextErrors.usn = 'USN is required.';
    } else if (!/^[A-Z0-9-]{3,20}$/i.test(trimmedUsn)) {
      nextErrors.usn = 'USN must be 3–20 alphanumeric characters.';
    } else {
      const duplicateUsn = existingStudents.some(
        (s) =>
          s.id !== editingStudent?.id &&
          s.usn.toUpperCase() === trimmedUsn
      );
      if (duplicateUsn) {
        nextErrors.usn = `A student with USN "${trimmedUsn}" already exists.`;
      }
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    } else {
      const duplicateEmail = existingStudents.some(
        (s) =>
          s.id !== editingStudent?.id &&
          s.email.toLowerCase() === trimmedEmail
      );
      if (duplicateEmail) {
        nextErrors.email = 'This email address is already registered.';
      }
    }

    if (!department.trim()) {
      nextErrors.department = 'Please select a department.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      name: name.trim(),
      usn: usn.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      department: department.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="student-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {editingStudent ? 'Edit Student Information' : 'Add New Student'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingStudent
                ? 'Update student details below and save changes.'
                : 'Enter student details to register them in the roster.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {/* Student Name */}
          <div>
            <label
              htmlFor="student-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g. Aarav Sharma"
              className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.name
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.name}
              </p>
            )}
          </div>

          {/* USN & Department */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-usn"
                className="block text-sm font-medium text-slate-700"
              >
                USN (University Seat No.)
              </label>
              <input
                id="student-usn"
                type="text"
                value={usn}
                onChange={(e) => {
                  setUsn(e.target.value.toUpperCase());
                  if (errors.usn)
                    setErrors((prev) => ({ ...prev, usn: undefined }));
                }}
                placeholder="e.g. 1AE24CS011"
                className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 font-mono text-sm text-slate-900 uppercase placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.usn
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              />
              {errors.usn && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.usn}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-department"
                className="block text-sm font-medium text-slate-700"
              >
                Department
              </label>
              <select
                id="student-department"
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  if (errors.department)
                    setErrors((prev) => ({ ...prev, department: undefined }));
                }}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.department
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
                }`}
              >
                <option value="" disabled>
                  Select department
                </option>
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {errors.department && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.department}
                </p>
              )}
            </div>
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="student-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="student-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email)
                  setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="e.g. aarav.sharma@attendease.edu"
              className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          {/* Form Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              {editingStudent ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
