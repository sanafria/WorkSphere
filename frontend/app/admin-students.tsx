import { router } from 'expo-router';
import { ListScreen } from '@/src/components/ListScreen';

export default function AdminStudents() {
  return (
    <ListScreen
      title="Students" testID="admin-students-screen" path="/admin/students"
      subtitle={(a, s) => `${s.length} of ${a.length} students`}
      search={(x) => `${x.name} ${x.usn} ${x.email}`}
      filters={[{ key: 'all', label: 'All', test: () => true }, ...['1', '3', '5', '7'].map((s) => ({ key: s, label: `Sem ${s}`, test: (x: any) => String(x.semester) === s })), { key: 'inactive', label: 'Inactive', test: (x: any) => x.status && x.status !== 'Active' }]}
      keyOf={(x) => x.usn}
      map={(x) => ({ title: x.name, subtitle: `${x.usn} · Sem ${x.semester} ${x.section} · ${x.academic_year}`, badge: x.status, meta: [x.email, x.phone, x.mentor_name && `Mentor ${x.mentor_name}`, `CGPA ${x.cgpa}`].filter(Boolean).join(' · '), onPress: () => router.push(`/student-detail/${x.usn}`) })}
      emptyText="No students found."
    />
  );
}
