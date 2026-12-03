export type NavSection =
  | 'dashboard'
  | 'students'
  | 'attendance'
  | 'reports'
  | 'settings';

export type AttendanceStatus = 'present' | 'absent';

export interface Student {
  id: string;
  name: string;
  usn: string;
  email: string;
  department: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  updatedAt: string;
}

export interface AppSettings {
  institutionName: string;
  academicTerm: string;
  minAttendanceThreshold: number;
  departments: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface StudentAttendanceSummary {
  student: Student;
  presentCount: number;
  absentCount: number;
  totalClasses: number;
  percentage: number;
}

export interface DailySessionSummary {
  date: string;
  presentCount: number;
  absentCount: number;
  totalMarked: number;
  percentage: number;
  lastUpdated: string;
}
