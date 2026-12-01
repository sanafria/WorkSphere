import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useStudentOverview, useUnread } from '@/src/hooks';
import { Badge, Body, Card, fmtDate, H, IconButton, Kpi, KpiGrid, Muted, pct, Screen, Section, StateView, statusTone } from '@/src/components/ui';

export default function StudentHome() {
  const q = useStudentOverview();
  const unread = useUnread();
  const p = q.data?.profile; const k = q.data?.kpis;
  return (
    <Screen
      title={p ? `Hi, ${p.name.split(' ')[0]}` : 'Dashboard'}
      subtitle={p ? `${p.usn} · Sem ${p.semester} · Sec ${p.section}` : 'Student portal'}
      tab refreshing={q.isRefetching} onRefresh={() => { q.refetch(); unread.refetch(); }}
      right={<IconButton icon="notifications-outline" badge={unread.data} onPress={() => router.push('/notifications')} testID="student-notifications-button" />}
      testID="student-home-screen"
    >
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {k && (
        <>
          <KpiGrid>
            <Kpi label="Overall attendance" value={pct(k.overall_attendance_pct)} icon="checkmark-done" tone={Number(k.overall_attendance_pct) >= 75 ? 'good' : 'bad'} testID="kpi-attendance" />
            <Kpi label="Average CIE" value={k.average_cie ?? 0} icon="document-text" tone="brand" testID="kpi-cie" />
            <Kpi label="Eligibility" value={k.eligibility_status} icon="shield-checkmark" tone={statusTone(k.eligibility_status)} testID="kpi-eligibility" />
            <Kpi label={`CGPA · SGPA ${k.sgpa}`} value={k.cgpa} icon="trophy" testID="kpi-cgpa" />
          </KpiGrid>
          <Card testID="mentor-card" onPress={() => router.push('/mentorship')}>
            <Muted>YOUR MENTOR</Muted>
            <H>{p?.mentor_name || 'Not assigned yet'}</H>
            {!!p?.mentor_email && <Muted>{p.mentor_email}</Muted>}
          </Card>
          {k.pending_concession_count > 0 && <Badge label={`${k.pending_concession_count} concession request(s) pending`} tone="warn" testID="pending-concessions-badge" />}
          <Section title="Shortage watch" />
          {(q.data.subject_table || []).filter((s: any) => s.held > 0 && s.attendance_pct < 75).slice(0, 4).map((s: any, i: number) => (
            <Card key={s.course_id} index={i} testID={`shortage-${s.course_code}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <H style={{ flex: 1, fontSize: 14 }}>{s.course_name}</H><Badge label={pct(s.attendance_pct)} tone="bad" />
              </View>
              <Muted>{s.attended}/{s.held} classes attended</Muted>
            </Card>
          ))}
          {!(q.data.subject_table || []).some((s: any) => s.held > 0 && s.attendance_pct < 75) && <Muted>No subjects below 75% attendance.</Muted>}
          <Section title="Announcements" />
          {(q.data.announcements || []).map((a: any, i: number) => (
            <Card key={a.announcement_id} index={i} testID={`announcement-${a.announcement_id}`}>
              <H>{a.title}</H>
              <Body>{a.message || a.body}</Body>
              <Muted>{a.published_by_name} · {fmtDate(a.published_at)}</Muted>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
