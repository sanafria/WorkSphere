import React from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Card, H, Muted, Screen, StateView } from '@/src/components/ui';
import { colors, radius } from '@/src/theme';

export default function Workload() {
  const q = useApi<any>('/hod/faculty-workload', (j) => j);
  const items = list(q.data?.data);
  return (
    <Screen back title="Faculty workload" subtitle={q.data ? `${q.data.active_term} term · ${items.length} faculty` : 'Contact hours vs norms'} refreshing={q.isRefetching} onRefresh={q.refetch} testID="workload-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No faculty found." />
      {items.map((f, i) => {
        const ratio = Math.min(1, (Number(f.total_contact_hours) || 0) / Math.max(1, Number(f.min_required_hours) || 1));
        return (
          <Card key={f.faculty_id} index={i} testID={`workload-${f.faculty_id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{f.name}</H><Muted>{f.designation} · {f.faculty_id}</Muted></View>
              <Badge label={f.status} />
            </View>
            <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
              <View style={{ width: `${ratio * 100}%`, height: 6, borderRadius: radius.pill, backgroundColor: ratio >= 1 ? colors.success : colors.warning }} />
            </View>
            <Muted>{f.total_contact_hours}/{f.min_required_hours} hrs · {f.total_subjects} subjects · {f.lab_hours} lab hrs · {f.mentees_count} mentees</Muted>
          </Card>
        );
      })}
    </Screen>
  );
}
