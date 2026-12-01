import { router, useLocalSearchParams } from 'expo-router';
import { ListScreen } from '@/src/components/ListScreen';
import { pct } from '@/src/components/ui';

export default function SubjectEligibility() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ListScreen
      title="Eligibility" testID="subject-eligibility-screen" path={`/faculty/subjects/${id}/eligibility`}
      select={(j) => j.data?.students || []}
      titleFrom={(j) => j.data?.subject ? `${j.data.subject.name} · Eligibility` : undefined}
      subtitle={(a, s) => `${s.length} of ${a.length} students`}
      search={(s) => `${s.student_name} ${s.usn}`}
      filters={[
        { key: 'all', label: 'All', test: () => true },
        { key: 'eligible', label: 'Eligible', test: (s) => /^eligible/i.test(s.status) },
        { key: 'detained', label: 'Detained', test: (s) => /detain/i.test(s.status) },
      ]}
      keyOf={(s) => s.usn}
      map={(s) => ({
        title: s.student_name, subtitle: s.usn, badge: s.status,
        meta: `Attendance ${pct(s.attendance_percentage)} (${s.effective_attended}/${s.classes_held}${s.concession_added ? `, +${s.concession_added} concession` : ''}) · CIE ${s.cie_marks}${s.classes_needed ? ` · needs ${s.classes_needed} classes` : s.can_miss ? ` · can miss ${s.can_miss}` : ''}`,
        onPress: () => router.push(`/mentee/${s.usn}`),
      })}
      emptyText="No students enrolled."
    />
  );
}
