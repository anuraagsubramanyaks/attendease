import {
  createSampleAttendance,
  createSampleStudents,
  DEFAULT_SETTINGS,
} from '../data/sampleData';
import { AppSettings, AttendanceRecord, Student } from '../types';

const STORAGE_KEYS = {
  STUDENTS: 'attendease_students_v1',
  ATTENDANCE: 'attendease_attendance_v1',
  SETTINGS: 'attendease_settings_v1',
  INITIALIZED: 'attendease_initialized_v1',
} as const;

export interface AttendEaseStoreState {
  students: Student[];
  attendance: AttendanceRecord[];
  settings: AppSettings;
}

function safeParseJSON<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function deduplicateAttendance(
  records: AttendanceRecord[]
): AttendanceRecord[] {
  const byKey = new Map<string, AttendanceRecord>();
  for (const record of records) {
    if (!record.studentId || !record.date) continue;
    const key = `${record.date}__${record.studentId}`;
    byKey.set(key, {
      ...record,
      id: key,
    });
  }
  return Array.from(byKey.values());
}

export function loadStoreState(): AttendEaseStoreState {
  const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

  if (!isInitialized) {
    const sampleStudents = createSampleStudents();
    const sampleAttendance = createSampleAttendance(sampleStudents);
    const state: AttendEaseStoreState = {
      students: sampleStudents,
      attendance: sampleAttendance,
      settings: DEFAULT_SETTINGS,
    };
    saveStoreState(state);
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return state;
  }

  const students = safeParseJSON<Student[]>(
    localStorage.getItem(STORAGE_KEYS.STUDENTS),
    []
  );
  const rawAttendance = safeParseJSON<AttendanceRecord[]>(
    localStorage.getItem(STORAGE_KEYS.ATTENDANCE),
    []
  );
  const settings = safeParseJSON<AppSettings>(
    localStorage.getItem(STORAGE_KEYS.SETTINGS),
    DEFAULT_SETTINGS
  );

  return {
    students: Array.isArray(students) ? students : [],
    attendance: deduplicateAttendance(
      Array.isArray(rawAttendance) ? rawAttendance : []
    ),
    settings: {
      institutionName:
        settings?.institutionName || DEFAULT_SETTINGS.institutionName,
      academicTerm: settings?.academicTerm || DEFAULT_SETTINGS.academicTerm,
      minAttendanceThreshold:
        typeof settings?.minAttendanceThreshold === 'number'
          ? settings.minAttendanceThreshold
          : DEFAULT_SETTINGS.minAttendanceThreshold,
      departments:
        Array.isArray(settings?.departments) && settings.departments.length > 0
          ? settings.departments
          : DEFAULT_SETTINGS.departments,
    },
  };
}

export function saveStudents(students: Student[]): void {
  localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
}

export function saveAttendance(attendance: AttendanceRecord[]): void {
  const deduped = deduplicateAttendance(attendance);
  localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(deduped));
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function saveStoreState(state: AttendEaseStoreState): void {
  saveStudents(state.students);
  saveAttendance(state.attendance);
  saveSettings(state.settings);
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
}

export function resetToSampleData(): AttendEaseStoreState {
  const sampleStudents = createSampleStudents();
  const sampleAttendance = createSampleAttendance(sampleStudents);
  const state: AttendEaseStoreState = {
    students: sampleStudents,
    attendance: sampleAttendance,
    settings: DEFAULT_SETTINGS,
  };
  saveStoreState(state);
  return state;
}

export function clearAllData(): AttendEaseStoreState {
  const state: AttendEaseStoreState = {
    students: [],
    attendance: [],
    settings: DEFAULT_SETTINGS,
  };
  saveStoreState(state);
  return state;
}
