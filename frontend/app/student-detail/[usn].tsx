import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Body, Button, Card, H, Kpi, KpiGrid, Muted, pct, Screen, Section, StateView } from '@/src/components/ui';

export default function StudentDetail() {
  const { usn } = useLocalSearchParams<{ usn: string }>();
  const q = useApi<any>(`/hod/students/${usn}`);
  const att = useApi<any>(`/hod/students/${usn}/attendance`);
  const cie = useApi<any>(`/hod/students/${usn}/cie`);
  const s = q.data || {};
  const [showAll, setShowAll] = useState(false);
  const attAll = list(att.data?.subjects || att.data).filter((r) => !r.semester || String(r.semester) === String(s.semester));
  const cieAll = list(cie.data?.subjects || cie.data).filter((r) => !r.semester || String(r.semester) === String(s.semester));
  const attRows = showAll ? attAll : attAll.slice(0, 8);
  const cieRows = showAll ? cieAll : cieAll.slice(0, 8);
  const more = !showAll && (attAll.length > 8 || cieAll.length > 8);
  return (
    <Screen back title={s.name || usn} subtitle={`${usn}${s.semester ? ` · Sem ${s.semester} ${s.section}` : ''}`} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); att.refetch(); cie.refetch(); }} testID="student-detail-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {q.data && (
        <>
          <KpiGrid>
            <Kpi label="CGPA" value={s.cgpa} icon="trophy" testID="student-detail-cgpa" />
            <Kpi label="SGPA" value={s.sgpa} icon="stats-chart" testID="student-detail-sgpa" />
          </KpiGrid>
          <Card testID="student-detail-card">
            <Body>Mentor: {s.mentor_name || 'Not assigned'}</Body>
            <Muted>{[s.email, s.phone, s.dob && `DOB ${s.dob}`].filter(Boolean).join(' · ')}</Muted>
            <Badge label={s.status} />
          </Card>
        </>
      )}
      <Section title="Attendance" />
      <StateView loading={att.isLoading} empty={!att.isLoading && !attRows.length} emptyText="No attendance records." />
      {attRows.map((r, i) => (
        <Card key={`a-${i}`} index={i} testID={`student-detail-att-${i}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1, fontSize: 14 }}>{r.subject_name || r.name || r.subject_code}</H><Badge label={pct(r.attendance_percentage ?? r.percentage)} />
          </View>
          <Muted>{r.classes_attended ?? r.attended}/{r.classes_held ?? r.held} attended</Muted>
        </Card>
      ))}
      <Section title="CIE" />
      <StateView loading={cie.isLoading} empty={!cie.isLoading && !cieRows.length} emptyText="No CIE records." />
      {cieRows.map((r, i) => (
        <Card key={`c-${i}`} index={i} testID={`student-detail-cie-${i}`}>
          <H style={{ fontSize: 14 }}>{r.subject_name || r.name || r.subject_code}</H>
          <Muted>IA1 {r.ia1 ?? '—'} · IA2 {r.ia2 ?? '—'} · IA3 {r.ia3 ?? '—'} · CTA {r.cta ?? '—'} · CIE {r.calculated_cie ?? r.cie_marks ?? r.total ?? '—'}</Muted>
        </Card>
      ))}
      {more && <Button title="Show all subjects" variant="secondary" onPress={() => setShowAll(true)} testID="student-detail-show-all" />}
    </Screen>
  );
}
