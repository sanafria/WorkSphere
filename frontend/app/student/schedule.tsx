import { useApi } from '@/src/api';
import { TimetableScreen } from '@/src/components/Timetable';
import { useStudentOverview } from '@/src/hooks';

export default function Schedule() {
  const o = useStudentOverview();
  const p = o.data?.profile;
  const q = useApi<any>(p ? `/timetable?semester=${p.semester}&section=${encodeURIComponent(p.section || 'A')}` : null);
  return <TimetableScreen q={p ? q : o} title="Schedule" subtitle={p ? `Semester ${p.semester} · Section ${p.section}` : 'Weekly timetable'} tab />;
}
