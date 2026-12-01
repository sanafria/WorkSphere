import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { Badge, Button, Card, H, Muted, Screen, StateView } from '@/src/components/ui';

export default function Classes() {
  const q = useApi<any[]>('/faculty/me/subjects');
  const items = q.data || [];
  return (
    <Screen title="Classes" subtitle="Mark attendance & enter CIE" tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="faculty-classes-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No subjects allocated to you this term." emptyIcon="book-outline" />
      {items.map((s, i) => (
        <Card key={`${s.subject_id}-${s.section}-${s.teaching_role}`} index={i} testID={`class-card-${s.subject_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{s.name}</H><Muted>{s.code} · Sem {s.semester} {s.section} · {s.course_type}</Muted></View>
            <Badge label={s.teaching_role || 'Faculty'} tone="brand" />
          </View>
          <Muted>{s.student_count} students · {s.classes_held} classes held · {s.credits} credits</Muted>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Attendance" icon="checkmark-done" style={{ flex: 1 }} onPress={() => router.push(`/mark-attendance/${s.subject_id}`)} testID={`class-attendance-button-${s.subject_id}`} />
            <Button title="CIE" icon="create-outline" variant="secondary" style={{ flex: 1 }} onPress={() => router.push(`/cie/${s.subject_id}`)} testID={`class-cie-button-${s.subject_id}`} />
          </View>
          <Button title="Eligibility list" icon="shield-checkmark-outline" variant="secondary" onPress={() => router.push(`/eligibility/${s.subject_id}`)} testID={`class-eligibility-button-${s.subject_id}`} />
        </Card>
      ))}
    </Screen>
  );
}
