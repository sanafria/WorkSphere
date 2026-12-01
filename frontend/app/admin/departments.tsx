import React from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Card, H, Muted, Screen, StateView } from '@/src/components/ui';

export default function Departments() {
  const q = useApi<any[]>('/admin/departments');
  const items = list(q.data);
  return (
    <Screen title="Departments" subtitle={`${items.length} departments`} tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="admin-departments-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No departments configured." emptyIcon="business-outline" />
      {items.map((d, i) => (
        <Card key={d.department_id} index={i} testID={`department-${d.department_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{d.name}</H><Muted>{d.code}</Muted></View>
            <Badge label={d.status} />
          </View>
          <Muted>{d.student_count} students · {d.faculty_count} faculty</Muted>
        </Card>
      ))}
    </Screen>
  );
}
