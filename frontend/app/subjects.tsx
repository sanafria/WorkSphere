import { ListScreen } from '@/src/components/ListScreen';

export default function Subjects() {
  return (
    <ListScreen
      title="Subjects" testID="subjects-screen" path="/admin/subjects"
      subtitle={(a, s) => `${s.length} of ${a.length} subjects`}
      search={(x) => `${x.name} ${x.code} ${x.assigned_faculty_name || ''}`}
      filters={[{ key: 'all', label: 'All', test: () => true }, ...['1', '2', '3', '4', '5', '6', '7', '8'].map((s) => ({ key: s, label: `Sem ${s}`, test: (x: any) => String(x.semester) === s }))]}
      keyOf={(x) => x.subject_id}
      map={(x) => ({ title: x.name, subtitle: `${x.code} · Sem ${x.semester} ${x.section} · ${x.course_type}`, badge: `${x.credits} cr`, meta: `${x.hours_per_week} hrs/week · ${x.assigned_faculty_name || 'Unassigned'} · ${x.academic_year}` })}
      emptyText="No subjects configured."
    />
  );
}
