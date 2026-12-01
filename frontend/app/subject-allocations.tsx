import { ListScreen } from '@/src/components/ListScreen';

const SEMS = ['1', '3', '5', '7'];

export default function SubjectAllocations() {
  return (
    <ListScreen
      title="Subject allocation" testID="subject-allocations-screen" path="/hod/subject-allocations"
      subtitle={(a, s) => `${s.length} of ${a.length} allocations`}
      search={(x) => `${x.subject_name} ${x.subject_code} ${x.faculty_name}`}
      filters={[{ key: 'all', label: 'All', test: () => true }, ...SEMS.map((s) => ({ key: s, label: `Sem ${s}`, test: (x: any) => String(x.semester) === s }))]}
      keyOf={(x) => x.allocation_id}
      map={(x) => ({
        title: x.subject_name, subtitle: `${x.subject_code} · Sem ${x.semester} ${x.section} · ${x.course_type} · ${x.credits} cr`, badge: x.role,
        meta: `${x.faculty_name}${x.assistant_faculty_name ? ` + ${x.assistant_faculty_name}` : ''} · ${x.academic_year}`,
      })}
      emptyText="No subjects allocated yet."
    />
  );
}
