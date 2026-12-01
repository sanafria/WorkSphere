import React, { useState } from 'react';
import { View } from 'react-native';
import { Badge, Card, Chips, H, Muted, pct, Screen, StateView } from '@/src/components/ui';
import { colors, radius } from '@/src/theme';
import { useStudentOverview } from '@/src/hooks';

export default function Academics() {
  const q = useStudentOverview();
  const [tab, setTab] = useState<'attendance' | 'cie'>('attendance');
  const subjects = q.data?.subject_table || [];
  const marks = q.data?.marks_by_course || [];
  return (
    <Screen title="Academics" subtitle="Attendance & CIE, live from the portal" tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="student-academics-screen"
      stickyBelowHeader={<Chips value={tab} onChange={setTab} testIDPrefix="academics-tab" options={[{ key: 'attendance', label: 'Attendance' }, { key: 'cie', label: 'CIE Marks' }]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && subjects.length === 0} emptyText="No registered subjects found." />
      {tab === 'attendance' && subjects.map((s: any, i: number) => (
        <Card key={s.course_id} index={i} testID={`attendance-subject-${s.course_code}`}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{s.course_name}</H><Muted>{s.course_code}</Muted></View>
            <Badge label={s.status} />
          </View>
          <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
            <View style={{ width: `${Math.min(100, Number(s.attendance_pct) || 0)}%`, height: 6, borderRadius: radius.pill, backgroundColor: Number(s.attendance_pct) >= 75 ? colors.success : colors.error }} />
          </View>
          <Muted>{pct(s.attendance_pct)} · {s.attended}/{s.held} attended{s.concession ? ` · +${s.concession} concession` : ''}</Muted>
        </Card>
      ))}
      {tab === 'cie' && marks.map((m: any, i: number) => (
        <Card key={m.course_code} index={i} testID={`cie-subject-${m.course_code}`}>
          <H style={{ fontSize: 15 }}>{m.course_name}</H><Muted>{m.course_code}</Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(m.assessments || []).map((a: any) => (
              <View key={a.type} style={{ backgroundColor: colors.surfaceTertiary, borderRadius: radius.sm, padding: 8, minWidth: 72 }}>
                <Muted>{a.type}</Muted><H style={{ fontSize: 15 }}>{a.score ?? '—'}<Muted>/{a.max_score}</Muted></H>
              </View>
            ))}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
