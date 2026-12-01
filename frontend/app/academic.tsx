import React, { useState } from 'react';
import { router } from 'expo-router';
import { Chips, pct } from '@/src/components/ui';
import { ListScreen } from '@/src/components/ListScreen';

type T = 'eligibility' | 'attendance' | 'cie' | 'at-risk';

export default function AcademicMonitoring() {
  const [t, setT] = useState<T>('eligibility');
  return (
    <ListScreen
      key={t}
      title="Academic monitoring" testID="academic-monitoring-screen" path={`/hod/academic/${t}`}
      top={<Chips value={t} onChange={setT} testIDPrefix="academic-tab" options={[{ key: 'eligibility', label: 'Eligibility' }, { key: 'attendance', label: 'Attendance' }, { key: 'cie', label: 'CIE' }, { key: 'at-risk', label: 'At risk' }]} />}
      subtitle={(a, s) => `${s.length} of ${a.length} records`}
      search={(x) => `${x.name || x.student_name || ''} ${x.usn || ''} ${x.subject_name || ''}`}
      filters={[
        { key: 'all', label: 'All', test: () => true },
        { key: 'high', label: 'High risk', test: (x) => /high|detain/i.test(`${x.detention_risk || ''} ${x.status || ''}`) },
        { key: 'ok', label: 'Eligible', test: (x) => /^eligible/i.test(x.status || '') },
      ]}
      keyOf={(x, i) => `${x.usn || ''}-${x.subject_id || x.subject_code || ''}-${i}`}
      map={(x) => ({
        title: x.name || x.student_name || x.subject_name, subtitle: [x.usn, x.semester && `Sem ${x.semester} ${x.section || ''}`, x.subject_code].filter(Boolean).join(' · '),
        badge: x.status || x.detention_risk || x.risk_flag,
        meta: [x.overall_attendance != null && `Attendance ${pct(x.overall_attendance)}`, x.attendance_percentage != null && `Attendance ${pct(x.attendance_percentage)}`, x.average_cie != null && `Avg CIE ${x.average_cie}`, x.cie_marks != null && `CIE ${x.cie_marks}`, x.detention_risk && `Risk ${x.detention_risk}`].filter(Boolean).join(' · '),
        onPress: x.usn ? () => router.push(`/student-detail/${x.usn}`) : undefined,
      })}
      emptyText="No records for this view yet."
    />
  );
}
