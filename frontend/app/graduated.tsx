import React from 'react';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { ListScreen } from '@/src/components/ListScreen';
import { Kpi, KpiGrid } from '@/src/components/ui';

export default function Graduated() {
  const st = useApi<any>('/admin/graduated-students/stats');
  return (
    <ListScreen
      title="Graduated students" testID="graduated-screen" path="/admin/graduated-students"
      header={st.data ? (
        <KpiGrid>
          <Kpi label="Total graduated" value={st.data.total_graduated} icon="school" tone="brand" testID="graduated-total" />
          <Kpi label={`Average CGPA · ${st.data.latest_year}`} value={st.data.average_cgpa} icon="trophy" testID="graduated-cgpa" />
        </KpiGrid>
      ) : undefined}
      search={(x) => `${x.name} ${x.usn}`}
      keyOf={(x) => x.usn}
      map={(x) => ({ title: x.name, subtitle: `${x.usn} · Batch ${x.graduation_year || x.passout_year || '—'}`, meta: `CGPA ${x.cgpa ?? '—'}`, onPress: () => router.push(`/student-detail/${x.usn}`) })}
      emptyText="No graduated students recorded yet."
      emptyIcon="school-outline"
    />
  );
}
