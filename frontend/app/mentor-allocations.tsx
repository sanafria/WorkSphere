import { router } from 'expo-router';
import { ListScreen } from '@/src/components/ListScreen';
import { fmtDate } from '@/src/components/ui';

export default function MentorAllocations() {
  return (
    <ListScreen
      title="Mentor allocation" testID="mentor-allocations-screen" path="/hod/mentor-allocations"
      subtitle={(a, s) => `${s.length} of ${a.length} students mapped`}
      search={(x) => `${x.student_name} ${x.usn} ${x.mentor_name}`}
      filters={[{ key: 'all', label: 'All', test: () => true }, ...['1', '3', '5', '7'].map((s) => ({ key: s, label: `Sem ${s}`, test: (x: any) => String(x.semester) === s }))]}
      keyOf={(x) => x.usn}
      map={(x) => ({ title: x.student_name, subtitle: `${x.usn} · Sem ${x.semester} ${x.section}`, meta: `Mentor ${x.mentor_name} (${x.faculty_id}) · since ${fmtDate(x.assigned_at)}`, onPress: () => router.push(`/student-detail/${x.usn}`) })}
      emptyText="No mentor allocations yet."
    />
  );
}
