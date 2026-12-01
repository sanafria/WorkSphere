import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { useUnread, list } from '@/src/hooks';
import { Body, Card, fmtDate, H, IconButton, Kpi, KpiGrid, Muted, pct, Screen, Section, StateView } from '@/src/components/ui';
import { colors, radius } from '@/src/theme';

export default function HodHome() {
  const { user } = useAuth();
  const q = useApi<any>('/hod/overview');
  const unread = useUnread();
  const k = q.data?.kpis; const c = q.data?.config;
  return (
    <Screen title="Department" subtitle={c ? `${user?.name} · ${c.academic_year} ${c.semester_term} term` : user?.name} tab
      refreshing={q.isRefetching} onRefresh={() => { q.refetch(); unread.refetch(); }}
      right={<IconButton icon="notifications-outline" badge={unread.data} onPress={() => router.push('/notifications')} testID="hod-notifications-button" />}
      testID="hod-home-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {k && (
        <>
          <KpiGrid>
            <Kpi label="Students" value={k.total_students} icon="people" testID="kpi-students" />
            <Kpi label="Faculty" value={k.total_faculty} icon="person" testID="kpi-faculty" />
            <Kpi label="Detained students" value={k.detained_students} icon="alert-circle" tone="bad" testID="kpi-detained" />
            <Kpi label="Pending concessions" value={k.pending_concessions} icon="medkit" tone={k.pending_concessions ? 'warn' : 'good'} testID="kpi-pending-concessions" />
            <Kpi label="Avg attendance" value={pct(k.avg_attendance)} icon="checkmark-done" tone="brand" testID="kpi-avg-attendance" />
            <Kpi label={`Subjects allocated of ${k.total_subjects}`} value={k.allocated_subjects} icon="book" testID="kpi-allocated" />
            <Kpi label="Mentored students" value={k.mentored_students} icon="heart" tone="good" testID="kpi-mentored" />
            <Kpi label="Overdue tasks" value={k.overdue_tasks} icon="time" tone={k.overdue_tasks ? 'bad' : 'neutral'} testID="kpi-overdue" />
          </KpiGrid>
          <Card testID="hod-norms-card">
            <Muted>ELIGIBILITY NORMS</Muted>
            <Body>Minimum attendance {c?.minimum_attendance}% · Minimum CIE {c?.minimum_cie}</Body>
          </Card>
          <Section title="Students by year" />
          <Card testID="students-by-semester-card">
            {list(q.data.students_by_semester).map((s) => (
              <View key={s.semester} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Body>{s.year} · Sem {s.semester}</Body><Muted>{s.count}</Muted></View>
                <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
                  <View style={{ width: `${s.percentage}%`, height: 6, borderRadius: radius.pill, backgroundColor: colors.brand }} />
                </View>
              </View>
            ))}
          </Card>
          <Section title="Recent announcements" action={<Muted onPress={() => router.push('/announcements')}>Manage</Muted>} />
          {list(q.data.recent_announcements).slice(0, 3).map((a, i) => (
            <Card key={a.announcement_id} index={i} testID={`hod-announcement-${a.announcement_id}`}>
              <H style={{ fontSize: 15 }}>{a.title}</H><Body>{a.message}</Body><Muted>{fmtDate(a.published_at)}</Muted>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
