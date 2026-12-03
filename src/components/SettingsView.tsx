import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Download,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppSettings, AttendanceRecord, Student } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  settings: AppSettings;
  students: Student[];
  attendance: AttendanceRecord[];
  onSaveSettings: (nextSettings: AppSettings) => void;
  onImportBackup: (data: {
    students: Student[];
    attendance: AttendanceRecord[];
    settings: AppSettings;
  }) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onNotify: (
    type: 'success' | 'error' | 'info',
    title: string,
    description?: string
  ) => void;
}

export function SettingsView({
  settings,
  students,
  attendance,
  onSaveSettings,
  onImportBackup,
  onResetSampleData,
  onClearAllData,
  onNotify,
}: SettingsViewProps) {
  const [institutionName, setInstitutionName] = useState(
    settings.institutionName
  );
  const [academicTerm, setAcademicTerm] = useState(settings.academicTerm);
  const [threshold, setThreshold] = useState(
    String(settings.minAttendanceThreshold)
  );
  const [departments, setDepartments] = useState<string[]>(
    settings.departments
  );
  const [newDepartment, setNewDepartment] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInstitutionName(settings.institutionName);
    setAcademicTerm(settings.academicTerm);
    setThreshold(String(settings.minAttendanceThreshold));
    setDepartments(settings.departments);
  }, [settings]);

  const handleAddDepartment = () => {
    const trimmed = newDepartment.trim();
    if (!trimmed) {
      setFormError('Enter a department name before adding.');
      return;
    }
    const exists = departments.some(
      (d) => d.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setFormError(`Department "${trimmed}" already exists.`);
      return;
    }
    const updated = [...departments, trimmed];
    setDepartments(updated);
    setNewDepartment('');
    setFormError('');
    onSaveSettings({
      ...settings,
      departments: updated,
    });
  };

  const handleRemoveDepartment = (deptToRemove: string) => {
    if (departments.length <= 1) {
      onNotify(
        'error',
        'Cannot remove last department',
        'At least one department must remain configured.'
      );
      return;
    }
    const updated = departments.filter((d) => d !== deptToRemove);
    setDepartments(updated);
    onSaveSettings({
      ...settings,
      departments: updated,
    });
  };

  const handleSaveGeneral = (e: FormEvent) => {
    e.preventDefault();
    const trimmedInst = institutionName.trim();
    const trimmedTerm = academicTerm.trim();
    const parsedThreshold = Number(threshold);

    if (!trimmedInst) {
      setFormError('Institution name cannot be empty.');
      return;
    }
    if (!trimmedTerm) {
      setFormError('Academic term cannot be empty.');
      return;
    }
    if (
      Number.isNaN(parsedThreshold) ||
      parsedThreshold < 1 ||
      parsedThreshold > 100
    ) {
      setFormError('Minimum attendance threshold must be between 1 and 100.');
      return;
    }

    setFormError('');
    onSaveSettings({
      institutionName: trimmedInst,
      academicTerm: trimmedTerm,
      minAttendanceThreshold: Math.round(parsedThreshold),
      departments,
    });
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      students,
      attendance,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'attendease-backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('success', 'Backup Exported', 'Saved attendease-backup.json.');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !parsed ||
          !Array.isArray(parsed.students) ||
          !Array.isArray(parsed.attendance)
        ) {
          onNotify(
            'error',
            'Invalid backup file',
            'The selected JSON file does not match AttendEase backup format.'
          );
          return;
        }
        onImportBackup({
          students: parsed.students,
          attendance: parsed.attendance,
          settings: parsed.settings ?? settings,
        });
      } catch {
        onNotify(
          'error',
          'Import failed',
          'Could not parse JSON file. Please verify the file contents.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* General Academic Configuration */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Academic & Threshold Settings
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Configure institution details and the minimum attendance percentage
          used across reports and dashboard alerts.
        </p>

        <form onSubmit={handleSaveGeneral} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-institution"
                className="block text-sm font-medium text-slate-700"
              >
                Institution Name
              </label>
              <input
                id="settings-institution"
                type="text"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="settings-term"
                className="block text-sm font-medium text-slate-700"
              >
                Academic Term
              </label>
              <input
                id="settings-term"
                type="text"
                value={academicTerm}
                onChange={(e) => setAcademicTerm(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="max-w-xs">
            <label
              htmlFor="settings-threshold"
              className="block text-sm font-medium text-slate-700"
            >
              Minimum Attendance Threshold (%)
            </label>
            <input
              id="settings-threshold"
              type="number"
              min={1}
              max={100}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-600">{formError}</p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </section>

      {/* Department Management */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Departments
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Manage the academic departments available when adding or filtering
          students.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newDepartment}
            onChange={(e) => {
              setNewDepartment(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="Add new department (e.g. Data Science)"
            aria-label="New department name"
            className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="button"
            onClick={handleAddDepartment}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Department</span>
          </button>
        </div>

        <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {departments.map((dept) => (
            <li
              key={dept}
              className="flex items-center justify-between px-4 py-2.5 text-sm text-slate-800"
            >
              <span>{dept}</span>
              <button
                type="button"
                onClick={() => handleRemoveDepartment(dept)}
                aria-label={`Remove ${dept}`}
                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Data Storage & Backup
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          All student records ({students.length}) and attendance entries (
          {attendance.length}) are automatically persisted in your browser&apos;s
          localStorage.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Import JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset to Sample Data</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        isOpen={confirmAction !== null}
        title={
          confirmAction === 'reset'
            ? 'Reset to Sample Data'
            : 'Clear All Application Data'
        }
        message={
          confirmAction === 'reset'
            ? 'This will replace your current students and attendance records with the default 10 sample students and 5 sample sessions.'
            : 'This will permanently delete all registered students and attendance records from browser storage.'
        }
        confirmLabel={
          confirmAction === 'reset' ? 'Reset Data' : 'Clear Everything'
        }
        variant={confirmAction === 'reset' ? 'primary' : 'danger'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'reset') {
            onResetSampleData();
          } else {
            onClearAllData();
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );
}
