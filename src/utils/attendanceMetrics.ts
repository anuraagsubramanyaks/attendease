import {
  AttendanceRecord,
  DailySessionSummary,
  Student,
  StudentAttendanceSummary,
} from '../types';

export interface DashboardMetrics {
  totalStudents: number;
  totalClassesConducted: number;
  latestSessionDate: string | null;
  presentLatest: number;
  absentLatest: number;
  overallPercentage: number;
  totalEntries: number;
  totalPresentEntries: number;
}

export function computeDashboardMetrics(
  students: Student[],
  attendance: AttendanceRecord[]
): DashboardMetrics {
  const validStudentIds = new Set(students.map((s) => s.id));
  const validRecords = attendance.filter((r) =>
    validStudentIds.has(r.studentId)
  );

  const uniqueDates = Array.from(new Set(validRecords.map((r) => r.date))).sort(
    (a, b) => b.localeCompare(a)
  );

  const latestSessionDate = uniqueDates.length > 0 ? uniqueDates[0] : null;
  const latestRecords = latestSessionDate
    ? validRecords.filter((r) => r.date === latestSessionDate)
    : [];

  const presentLatest = latestRecords.filter(
    (r) => r.status === 'present'
  ).length;
  const absentLatest = latestRecords.filter(
    (r) => r.status === 'absent'
  ).length;

  const totalEntries = validRecords.length;
  const totalPresentEntries = validRecords.filter(
    (r) => r.status === 'present'
  ).length;
  const overallPercentage =
    totalEntries > 0 ? Math.round((totalPresentEntries / totalEntries) * 100) : 0;

  return {
    totalStudents: students.length,
    totalClassesConducted: uniqueDates.length,
    latestSessionDate,
    presentLatest,
    absentLatest,
    overallPercentage,
    totalEntries,
    totalPresentEntries,
  };
}

export function computeDailySessions(
  students: Student[],
  attendance: AttendanceRecord[]
): DailySessionSummary[] {
  const validStudentIds = new Set(students.map((s) => s.id));
  const byDate = new Map<string, AttendanceRecord[]>();

  for (const record of attendance) {
    if (!validStudentIds.has(record.studentId)) continue;
    const list = byDate.get(record.date) ?? [];
    list.push(record);
    byDate.set(record.date, list);
  }

  return Array.from(byDate.entries())
    .map(([date, records]) => {
      const presentCount = records.filter((r) => r.status === 'present').length;
      const absentCount = records.filter((r) => r.status === 'absent').length;
      const totalMarked = records.length;
      const percentage =
        totalMarked > 0 ? Math.round((presentCount / totalMarked) * 100) : 0;
      const lastUpdated = records.reduce(
        (latest, rec) => (rec.updatedAt > latest ? rec.updatedAt : latest),
        records[0]?.updatedAt ?? ''
      );
      return {
        date,
        presentCount,
        absentCount,
        totalMarked,
        percentage,
        lastUpdated,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function computeStudentSummaries(
  students: Student[],
  attendance: AttendanceRecord[],
  filterDate?: string
): StudentAttendanceSummary[] {
  const recordsByStudent = new Map<string, AttendanceRecord[]>();

  for (const record of attendance) {
    if (filterDate && record.date !== filterDate) continue;
    const list = recordsByStudent.get(record.studentId) ?? [];
    list.push(record);
    recordsByStudent.set(record.studentId, list);
  }

  return students.map((student) => {
    const records = recordsByStudent.get(student.id) ?? [];
    const presentCount = records.filter((r) => r.status === 'present').length;
    const absentCount = records.filter((r) => r.status === 'absent').length;
    const totalClasses = records.length;
    const percentage =
      totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

    return {
      student,
      presentCount,
      absentCount,
      totalClasses,
      percentage,
    };
  });
}

export interface DepartmentStat {
  department: string;
  studentCount: number;
  presentCount: number;
  totalRecords: number;
  percentage: number;
}

export function computeDepartmentStats(
  students: Student[],
  attendance: AttendanceRecord[]
): DepartmentStat[] {
  const studentDeptMap = new Map<string, string>();
  const deptCounts = new Map<string, number>();

  for (const student of students) {
    studentDeptMap.set(student.id, student.department);
    deptCounts.set(
      student.department,
      (deptCounts.get(student.department) ?? 0) + 1
    );
  }

  const deptAttendance = new Map<string, { present: number; total: number }>();

  for (const record of attendance) {
    const dept = studentDeptMap.get(record.studentId);
    if (!dept) continue;
    const current = deptAttendance.get(dept) ?? { present: 0, total: 0 };
    current.total += 1;
    if (record.status === 'present') {
      current.present += 1;
    }
    deptAttendance.set(dept, current);
  }

  return Array.from(deptCounts.entries())
    .map(([department, studentCount]) => {
      const stats = deptAttendance.get(department) ?? { present: 0, total: 0 };
      const percentage =
        stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
      return {
        department,
        studentCount,
        presentCount: stats.present,
        totalRecords: stats.total,
        percentage,
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
