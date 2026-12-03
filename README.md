# AttendEase – Student Attendance Management System

AttendEase is a responsive web application built with React, TypeScript, and Tailwind CSS that enables teachers and academic coordinators to manage student rosters, record daily attendance digitally, and analyze attendance reports with persistent browser storage.

## Technologies Used

- **Frontend**: React 19, TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 (Clean white and light-blue theme)
- **Icons**: Lucide React
- **Persistence**: Browser `localStorage` with structured JSON backup/restore and CSV export

## Key Features

1. **Dashboard**
   - Live overview metrics: total students, total classes conducted, present/absent counts for the latest recorded session, and overall attendance percentage.
   - Recent attendance activity log with quick edit links and department-level attendance breakdown.

2. **Student Management (CRUD)**
   - Add, view, edit, and delete student records (Name, USN, Email, Department).
   - Input validation including required fields, email format checks, and duplicate USN prevention.
   - Live search by student name or USN and filter by department.
   - Confirmation dialog prior to deleting a student record.

3. **Mark Attendance**
   - Date picker with quick "Today" selector and automatic duplicate-prevention per student and date.
   - Detects existing attendance records for a selected date and switches smoothly into edit mode.
   - Individual Present/Absent toggles, bulk "Mark All Present" / "Mark All Absent" actions, and department/search filtering.

4. **Attendance Reports**
   - Individual student attendance percentages visualized with progress bars and threshold status indicators.
   - Date-filterable attendance history log.
   - CSV export for sharing or archiving reports.

5. **Settings**
   - Configure institution name, academic term, minimum required attendance threshold, and active departments.
   - Export/import JSON backups, reset to sample dataset, or clear all records.

## How to Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open the application in your browser at `http://localhost:3000`.

4. Build for production:
   ```bash
   npm run build
   ```
