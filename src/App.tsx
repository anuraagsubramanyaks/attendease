import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { MarkAttendanceView } from './components/MarkAttendanceView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { StudentFormModal } from './components/StudentFormModal';
import { StudentsView } from './components/StudentsView';
import { ToastContainer } from './components/ToastContainer';
import { TopHeader } from './components/TopHeader';
import {
  clearAllData,
  deduplicateAttendance,
  loadStoreState,
  resetToSampleData,
  saveAttendance,
  saveSettings,
  saveStoreState,
  saveStudents,
} from './services/attendanceStore';
import {
  AppSettings,
  AttendanceRecord,
  AttendanceStatus,
  NavSection,
  Student,
  ToastMessage,
} from './types';
import { formatShortDate, getTodayISO } from './utils/dateUtils';

export default function App() {
  const [initialState] = useState(() => loadStoreState());
  const [students, setStudents] = useState<Student[]>(initialState.students);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(
    initialState.attendance
  );
  const [settings, setSettings] = useState<AppSettings>(initialState.settings);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>(
    () => getTodayISO()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (
      type: 'success' | 'error' | 'info',
      title: string,
      description?: string
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    saveStudents(students);
  }, [students]);

  useEffect(() => {
    saveAttendance(attendance);
  }, [attendance]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Student CRUD Handlers
  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    setStudentModalOpen(true);
  };

  const handleOpenEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (data: {
    name: string;
    usn: string;
    email: string;
    department: string;
  }) => {
    if (editingStudent) {
      setStudents((prev) =>
        prev.map((s) => (s.id === editingStudent.id ? { ...s, ...data } : s))
      );
      pushToast(
        'success',
        'Student Updated',
        `${data.name} (${data.usn}) has been updated.`
      );
    } else {
      const newStudent: Student = {
        id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...data,
        createdAt: new Date().toISOString(),
      };
      setStudents((prev) => [newStudent, ...prev]);
      pushToast(
        'success',
        'Student Added',
        `${data.name} (${data.usn}) is now registered.`
      );
    }
    setStudentModalOpen(false);
    setEditingStudent(null);
  };

  const handleDeleteStudent = (student: Student) => {
    setStudents((prev) => prev.filter((s) => s.id !== student.id));
    setAttendance((prev) => prev.filter((r) => r.studentId !== student.id));
    pushToast(
      'success',
      'Student Deleted',
      `${student.name} (${student.usn}) and their attendance records were removed.`
    );
  };

  // Attendance Handlers (enforces uniqueness per student + date)
  const handleSaveAttendanceForDate = (
    date: string,
    statusByStudentId: Record<string, AttendanceStatus>
  ) => {
    const timestamp = new Date().toISOString();
    const hadExisting = attendance.some((r) => r.date === date);

    setAttendance((prev) => {
      // Remove any existing records for this date so duplicates cannot occur
      const withoutDate = prev.filter((r) => r.date !== date);
      const nextDateRecords: AttendanceRecord[] = students.map((student) => ({
        id: `${date}__${student.id}`,
        studentId: student.id,
        date,
        status: statusByStudentId[student.id] ?? 'present',
        updatedAt: timestamp,
      }));
      return deduplicateAttendance([...withoutDate, ...nextDateRecords]);
    });

    const presentCount = students.filter(
      (s) => (statusByStudentId[s.id] ?? 'present') === 'present'
    ).length;

    pushToast(
      'success',
      hadExisting ? 'Attendance Updated' : 'Attendance Saved',
      `${formatShortDate(date)} · ${presentCount} of ${
        students.length
      } marked present.`
    );
  };

  const handleDeleteSession = (date: string) => {
    setAttendance((prev) => prev.filter((r) => r.date !== date));
    pushToast(
      'info',
      'Session Deleted',
      `Attendance records for ${formatShortDate(date)} were removed.`
    );
  };

  const handleEditSessionDate = (date: string) => {
    setSelectedAttendanceDate(date);
    setActiveSection('attendance');
  };

  // Settings & Backup Handlers
  const handleSaveSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    pushToast('success', 'Settings Saved', 'Configuration updated.');
  };

  const handleImportBackup = (data: {
    students: Student[];
    attendance: AttendanceRecord[];
    settings: AppSettings;
  }) => {
    const dedupedAttendance = deduplicateAttendance(data.attendance);
    const nextState = {
      students: data.students,
      attendance: dedupedAttendance,
      settings: data.settings,
    };
    saveStoreState(nextState);
    setStudents(nextState.students);
    setAttendance(nextState.attendance);
    setSettings(nextState.settings);
    pushToast(
      'success',
      'Backup Imported',
      `Loaded ${nextState.students.length} students and ${nextState.attendance.length} attendance entries.`
    );
  };

  const handleResetSampleData = () => {
    const fresh = resetToSampleData();
    setStudents(fresh.students);
    setAttendance(fresh.attendance);
    setSettings(fresh.settings);
    pushToast(
      'info',
      'Sample Data Restored',
      '10 sample students and 5 attendance sessions loaded.'
    );
  };

  const handleClearAllData = () => {
    const empty = clearAllData();
    setStudents(empty.students);
    setAttendance(empty.attendance);
    setSettings(empty.settings);
    pushToast(
      'info',
      'All Data Cleared',
      'All students and attendance records were removed.'
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        institutionName={settings.institutionName}
        academicTerm={settings.academicTerm}
        studentCount={students.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopHeader
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveSection}
          onOpenAddStudent={handleOpenAddStudent}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {activeSection === 'dashboard' && (
              <DashboardView
                students={students}
                attendance={attendance}
                settings={settings}
                onNavigate={setActiveSection}
                onEditSessionDate={handleEditSessionDate}
              />
            )}

            {activeSection === 'students' && (
              <StudentsView
                students={students}
                attendance={attendance}
                settings={settings}
                onOpenAddModal={handleOpenAddStudent}
                onOpenEditModal={handleOpenEditStudent}
                onDeleteStudent={handleDeleteStudent}
              />
            )}

            {activeSection === 'attendance' && (
              <MarkAttendanceView
                students={students}
                attendance={attendance}
                settings={settings}
                selectedDate={selectedAttendanceDate}
                onDateChange={setSelectedAttendanceDate}
                onSaveAttendance={handleSaveAttendanceForDate}
                onDeleteSession={handleDeleteSession}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === 'reports' && (
              <ReportsView
                students={students}
                attendance={attendance}
                settings={settings}
                onEditSessionDate={handleEditSessionDate}
                onNotify={pushToast}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                settings={settings}
                students={students}
                attendance={attendance}
                onSaveSettings={handleSaveSettings}
                onImportBackup={handleImportBackup}
                onResetSampleData={handleResetSampleData}
                onClearAllData={handleClearAllData}
                onNotify={pushToast}
              />
            )}
          </div>
        </main>
      </div>

      <StudentFormModal
        isOpen={studentModalOpen}
        editingStudent={editingStudent}
        departments={settings.departments}
        existingStudents={students}
        onClose={() => {
          setStudentModalOpen(false);
          setEditingStudent(null);
        }}
        onSave={handleSaveStudent}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
