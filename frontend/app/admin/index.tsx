import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { useUnread, list } from '@/src/hooks';
import { Body, Card, IconButton, Kpi, KpiGrid, Muted, Screen, Section, StateView } from '@/src/components/ui';

export default function AdminHome() {
  const q = useApi<any>('/admin/overview');
  const unread = useUnread();
  const s = q.data?.stats; const c = q.data?.academic_config;
  return (
    <Screen title="Administration" subtitle={q.data?.department || 'System overview'} tab refreshing={q.isRefetching} onRefresh={() => { q.refetch(); unread.refetch(); }}
      right={<IconButton icon="notifications-outline" badge={unread.data} onPress={() => router.push('/notifications')} testID="admin-notifications-button" />}
      testID="admin-home-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {s && (
        <>
          <KpiGrid>
            <Kpi label={`Students · ${s.active_students} active`} value={s.total_students} icon="people" tone="brand" testID="kpi-admin-students" />
            <Kpi label={`Faculty · ${s.active_faculty} active`} value={s.total_faculty} icon="person" testID="kpi-admin-faculty" />
            <Kpi label="Subjects" value={s.total_subjects} icon="book" testID="kpi-admin-subjects" />
            <Kpi label={`Accounts · ${s.inactive_accounts} inactive`} value={s.total_users} icon="key" tone={s.inactive_accounts ? 'warn' : 'good'} testID="kpi-admin-users" />
          </KpiGrid>
          <Section title="Users by role" />
          <Card testID="users-by-role-card">
            {list(q.data.users_by_role).map((r) => (
              <View key={r.role} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Body style={{ textTransform: 'capitalize' }}>{r.role}</Body><Muted>{r.count} total · {r.active} active</Muted>
              </View>
            ))}
          </Card>
          {c && (
            <>
              <Section title="Academic configuration" />
              <Card testID="academic-config-card">
                <Body>Academic year {c.academic_year} · {c.semester_term} term</Body>
                <Muted>Min attendance {c.minimum_attendance}% · Min CIE {c.minimum_cie} · IA max {c.max_ia_score} · CTA max {c.max_cta_score}</Muted>
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
