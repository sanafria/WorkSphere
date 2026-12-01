import React, { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { Badge, Card, Chips, H, Muted, pct, Screen, StateView } from '@/src/components/ui';

type F = 'all' | 'detained' | 'shortage';

export default function AtRisk() {
  const q = useApi<any[]>('/faculty/me/at-risk-students');
  const [f, setF] = useState<F>('all');
  const all = q.data || [];
  const items = all.filter((s) => f === 'all' || (f === 'detained' ? /detain/i.test(s.eligibility_status) : !/detain/i.test(s.eligibility_status)));
  return (
    <Screen back title="At-risk students" subtitle={`${all.length} across your subjects`} refreshing={q.isRefetching} onRefresh={q.refetch} testID="at-risk-screen"
      stickyBelowHeader={<Chips value={f} onChange={setF} testIDPrefix="at-risk-filter" options={[{ key: 'all', label: 'All' }, { key: 'detained', label: 'Detained' }, { key: 'shortage', label: 'Warning' }]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No students at risk. Great!" emptyIcon="happy-outline" />
      {items.map((s, i) => (
        <Card key={`${s.usn}-${s.subject_id}`} index={i} testID={`at-risk-${s.usn}-${s.subject_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{s.student_name}</H><Muted>{s.usn} · {s.subject_code}</Muted></View>
            <Badge label={s.risk_reason || s.eligibility_status} tone="bad" />
          </View>
          <Muted>Attendance {pct(s.attendance_percentage)} ({s.classes_attended}/{s.classes_held}) · CIE {s.cie_marks}{s.classes_needed ? ` · needs ${s.classes_needed} more classes` : ''}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
