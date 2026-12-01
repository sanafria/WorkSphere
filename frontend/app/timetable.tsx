import { useApi } from '@/src/api';
import { TimetableScreen } from '@/src/components/Timetable';

export default function FacultyTimetable() {
  const q = useApi<any[]>('/faculty/me/timetable');
  return <TimetableScreen q={q} title="My timetable" subtitle="Published weekly schedule" back />;
}
