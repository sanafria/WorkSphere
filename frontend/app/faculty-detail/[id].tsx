import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Body, Card, H, Kpi, KpiGrid, Muted, Screen, Section, StateView } from '@/src/components/ui';

export default function FacultyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useApi<any>(`/hod/faculty/${id}`);
  const subs = useApi<any[]>(`/hod/faculty/${id}/subjects`);
  const wl = useApi<any>(`/hod/faculty/${id}/workload`);
  const f = q.data?.faculty || q.data || {};
  const w = wl.data || {};
  return (
    <Screen back title={f.name || id} subtitle={`${f.designation || ''} · ${id}`} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); subs.refetch(); wl.refetch(); }} testID="faculty-detail-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {q.data && (
        <Card testID="faculty-detail-card">
          <Body>{[f.qualification, f.experience_years != null && `${f.experience_years} yrs experience`].filter(Boolean).join(' · ')}</Body>
          <Muted>{[f.email, f.phone].filter(Boolean).join(' · ')}</Muted>
          {!!f.status && <Badge label={f.status} />}
        </Card>
      )}
      {wl.data && (
        <KpiGrid>
          <Kpi label="Contact hours / week" value={w.weekly_teaching_hours ?? w.total_contact_hours ?? '—'} icon="time" testID="faculty-detail-hours" />
          <Kpi label="Mentees" value={w.mentees_count ?? f.mentees_count ?? '—'} icon="people" testID="faculty-detail-mentees" />
        </KpiGrid>
      )}
      <Section title="Subjects" />
      <StateView loading={subs.isLoading} empty={!subs.isLoading && !list(subs.data).length} emptyText="No subjects allocated." />
      {list(subs.data).map((s, i) => (
        <Card key={`${s.subject_id}-${s.section}-${i}`} index={i} testID={`faculty-detail-subject-${s.subject_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1, fontSize: 15 }}>{s.name || s.subject_name}</H>{!!(s.role || s.teaching_role) && <Badge label={s.role || s.teaching_role} tone="brand" />}
          </View>
          <Muted>{s.code || s.subject_code} · Sem {s.semester} {s.section} · {s.credits} credits</Muted>
        </Card>
      ))}
    </Screen>
  );
}
