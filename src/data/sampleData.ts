import { AppSettings, AttendanceRecord, Student } from '../types';
import { getOffsetDateISO } from '../utils/dateUtils';

export const DEFAULT_SETTINGS: AppSettings = {
  institutionName: 'AttendEase Academy',
  academicTerm: 'Fall Semester 2026',
  minAttendanceThreshold: 75,
  departments: [
    'Computer Science',
    'Information Science',
    'Electronics & Comm.',
    'Mechanical Eng.',
    'Civil Eng.',
  ],
};

export function createSampleStudents(): Student[] {
  const createdAt = new Date().toISOString();
  return [
    {
      id: 'stu-01',
      name: 'Aarav Sharma',
      usn: '1AE24CS001',
      email: 'aarav.sharma@attendease.edu',
      department: 'Computer Science',
      createdAt,
    },
    {
      id: 'stu-02',
      name: 'Diya Nair',
      usn: '1AE24CS002',
      email: 'diya.nair@attendease.edu',
      department: 'Computer Science',
      createdAt,
    },
    {
      id: 'stu-03',
      name: 'Rohan Kulkarni',
      usn: '1AE24CS003',
      email: 'rohan.kulkarni@attendease.edu',
      department: 'Computer Science',
      createdAt,
    },
    {
      id: 'stu-04',
      name: 'Meera Krishnan',
      usn: '1AE24IS004',
      email: 'meera.krishnan@attendease.edu',
      department: 'Information Science',
      createdAt,
    },
    {
      id: 'stu-05',
      name: 'Vikramaditya Rao',
      usn: '1AE24IS005',
      email: 'vikram.rao@attendease.edu',
      department: 'Information Science',
      createdAt,
    },
    {
      id: 'stu-06',
      name: 'Ananya Deshmukh',
      usn: '1AE24EC006',
      email: 'ananya.deshmukh@attendease.edu',
      department: 'Electronics & Comm.',
      createdAt,
    },
    {
      id: 'stu-07',
      name: 'Siddharth Menon',
      usn: '1AE24EC007',
      email: 'siddharth.menon@attendease.edu',
      department: 'Electronics & Comm.',
      createdAt,
    },
    {
      id: 'stu-08',
      name: 'Priya Subramanian',
      usn: '1AE24ME008',
      email: 'priya.s@attendease.edu',
      department: 'Mechanical Eng.',
      createdAt,
    },
    {
      id: 'stu-09',
      name: 'Kabir Verma',
      usn: '1AE24ME009',
      email: 'kabir.verma@attendease.edu',
      department: 'Mechanical Eng.',
      createdAt,
    },
    {
      id: 'stu-10',
      name: 'Neha Joshi',
      usn: '1AE24CV010',
      email: 'neha.joshi@attendease.edu',
      department: 'Civil Eng.',
      createdAt,
    },
  ];
}

export function createSampleAttendance(students: Student[]): AttendanceRecord[] {
  const sampleDates = [
    getOffsetDateISO(-5),
    getOffsetDateISO(-4),
    getOffsetDateISO(-3),
    getOffsetDateISO(-2),
    getOffsetDateISO(-1),
  ];

  // Deterministic attendance pattern per student across 5 sessions
  const absentMatrix: Record<string, number[]> = {
    'stu-01': [], // 100%
    'stu-02': [2], // 80%
    'stu-03': [1, 3], // 60% (below 75%)
    'stu-04': [], // 100%
    'stu-05': [4], // 80%
    'stu-06': [0], // 80%
    'stu-07': [0, 2, 4], // 40% (below 75%)
    'stu-08': [], // 100%
    'stu-09': [1, 4], // 60% (below 75%)
    'stu-10': [3], // 80%
  };

  const records: AttendanceRecord[] = [];

  sampleDates.forEach((date, dayIndex) => {
    const updatedAt = new Date(Date.now() - (5 - dayIndex) * 86400000).toISOString();
    students.forEach((student) => {
      const absentDays = absentMatrix[student.id] ?? [];
      const status = absentDays.includes(dayIndex) ? 'absent' : 'present';
      records.push({
        id: `${date}__${student.id}`,
        studentId: student.id,
        date,
        status,
        updatedAt,
      });
    });
  });

  return records;
}
