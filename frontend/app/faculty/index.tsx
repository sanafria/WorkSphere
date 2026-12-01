import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { useUnread, list } from '@/src/hooks';
import { Badge, Card, fmtDate, H, IconButton, Kpi, KpiGrid, Muted, Screen, Section, StateView } from '@/src/components/ui';

export default function FacultyHome() {
  const q = useApi<any>('/faculty/me/overview');
  const tt = useApi<any[]>('/faculty/me/timetable');
  const unread = useUnread();
  const p = q.data?.profile; const k = q.data?.kpis;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todays = list(tt.data).filter((e) => e.day_of_week === today).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
  return (
    <Screen title={p ? p.name : 'Dashboard'} subtitle={p ? `${p.designation} · ${p.faculty_id}` : 'Faculty portal'} tab
      refreshing={q.isRefetching} onRefresh={() => { q.refetch(); tt.refetch(); unread.refetch(); }}
      right={<IconButton icon="notifications-outline" badge={unread.data} onPress={() => router.push('/notifications')} testID="faculty-notifications-button" />}
      testID="faculty-home-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {k && (
        <>
          <KpiGrid>
            <Kpi label="Allocated subjects" value={k.allocated_subjects_count} icon="book" tone="brand" testID="kpi-subjects" />
            <Kpi label="Mentees" value={k.mentees_count} icon="people" testID="kpi-mentees" />
            <Kpi label="Weekly hours" value={k.total_weekly_hours} icon="time" testID="kpi-hours" />
            <Kpi label="Assigned tasks" value={k.assigned_tasks_count} icon="checkbox" tone={k.assigned_tasks_count ? 'warn' : 'good'} testID="kpi-tasks" />
          </KpiGrid>
          {k.concessions_awaiting_update > 0 && (
            <Card onPress={() => router.push('/concession-updates')} testID="concessions-awaiting-card">
              <Badge label={`${k.concessions_awaiting_update} approved concession(s) need attendance update`} tone="warn" />
            </Card>
          )}
          <Section title={`Today · ${today}`} action={<Muted onPress={() => router.push('/timetable')}>Full week</Muted>} />
          {!tt.isLoading && todays.length === 0 && <Muted>No classes scheduled for today.</Muted>}
          {todays.map((e, i) => (
            <Card key={e.entry_id} index={i} testID={`today-class-${e.entry_id}`} onPress={e.subject_id ? () => router.push(`/mark-attendance/${e.subject_id}`) : undefined}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <H style={{ fontSize: 15, flex: 1 }}>{e.subject_name}</H><Badge label={e.time_slot} tone="brand" />
              </View>
              <Muted>Sem {e.semester} {e.section} · {e.room_number}{e.batch && e.batch !== 'All' ? ` · ${e.batch}` : ''}</Muted>
            </Card>
          ))}
          {list(q.data.assigned_tasks).length > 0 && <Section title="Assigned tasks" action={<Muted onPress={() => router.push('/tasks')}>View all</Muted>} />}
          {list(q.data.assigned_tasks).slice(0, 3).map((t, i) => (
            <Card key={t.task_id || i} index={i} onPress={() => router.push('/tasks')} testID={`home-task-${t.task_id}`}>
              <H style={{ fontSize: 15 }}>{t.title}</H>
              <View style={{ flexDirection: 'row', gap: 8 }}><Badge label={t.status} /><Muted>Due {fmtDate(t.deadline)}</Muted></View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
