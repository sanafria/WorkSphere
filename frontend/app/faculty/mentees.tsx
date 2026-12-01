import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { Badge, Card, Chips, fmtDate, H, Muted, pct, Screen, StateView } from '@/src/components/ui';

type F = 'all' | 'risk' | 'ok';

export default function Mentees() {
  const q = useApi<any[]>('/faculty/me/mentees');
  const [f, setF] = useState<F>('all');
  const all = q.data || [];
  const items = all.filter((m) => f === 'all' || (f === 'risk' ? m.risk_flag && m.risk_flag !== 'Safe' : !m.risk_flag || m.risk_flag === 'Safe'));
  return (
    <Screen title="Mentees" subtitle={`${all.length} students assigned to you`} tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="faculty-mentees-screen"
      stickyBelowHeader={<Chips value={f} onChange={setF} testIDPrefix="mentee-filter" options={[{ key: 'all', label: 'All' }, { key: 'risk', label: 'Needs attention' }, { key: 'ok', label: 'On track' }]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No mentees in this view." emptyIcon="people-outline" />
      {items.map((m, i) => (
        <Card key={m.usn} index={i} onPress={() => router.push(`/mentee/${m.usn}`)} testID={`mentee-${m.usn}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{m.student_name}</H><Muted>{m.usn} · Sem {m.semester} {m.section}</Muted></View>
            <Badge label={m.risk_flag || 'Safe'} />
          </View>
          <Muted>Attendance {pct(m.overall_attendance)} · CIE {m.overall_cie} · {m.total_sessions} sessions · last {fmtDate(m.last_meeting_date)}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
