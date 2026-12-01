import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Button, Card, Chips, Field, H, Muted, pct, Screen, StateView } from '@/src/components/ui';
import { spacing } from '@/src/theme';

type F = 'all' | '1' | '3' | '5' | '7' | 'risk';

export default function HodStudents() {
  const q = useApi<any[]>('/hod/students/at-risk');
  const [f, setF] = useState<F>('all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(60);
  const all = list(q.data);
  const items = useMemo(() => all.filter((s) => {
    if (f === 'risk' && !/detain|risk|shortage/i.test(`${s.eligibility_status} ${s.academic_status}`)) return false;
    if (!['all', 'risk'].includes(f) && String(s.semester) !== f) return false;
    const t = search.trim().toLowerCase();
    return !t || `${s.name} ${s.usn}`.toLowerCase().includes(t);
  }), [all, f, search]);
  const sems = Array.from(new Set(all.map((s) => String(s.semester)))).sort();
  return (
    <Screen title="Students" subtitle={`${items.length} of ${all.length} students`} tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="hod-students-screen"
      stickyBelowHeader={
        <View>
          <View style={{ paddingHorizontal: spacing.lg }}><Field label="Search" value={search} onChangeText={setSearch} placeholder="Name or USN" testID="hod-student-search-input" /></View>
          <Chips value={f} onChange={setF} testIDPrefix="hod-student-filter" options={[{ key: 'all', label: 'All' }, { key: 'risk', label: 'Detained / at-risk' }, ...sems.map((s) => ({ key: s as F, label: `Sem ${s}` }))]} />
        </View>
      }>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No students match." emptyIcon="search-outline" />
      {items.slice(0, limit).map((s, i) => (
        <Card key={s.usn} index={i} testID={`hod-student-${s.usn}`} onPress={() => router.push(`/student-detail/${s.usn}`)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{s.name}</H><Muted>{s.usn} · Sem {s.semester} {s.section}</Muted></View>
            <Badge label={s.eligibility_status || s.academic_status || '—'} />
          </View>
          <Muted>Attendance {pct(s.attendance_percentage ?? s.overall_attendance)} · CIE {s.average_cie} · CGPA {s.cgpa} · Mentor {s.mentor_name || '—'}</Muted>
        </Card>
      ))}
      {items.length > limit && <Button title={`Show more (${items.length - limit} left)`} variant="secondary" onPress={() => setLimit(limit + 100)} testID="hod-students-show-more" />}
    </Screen>
  );
}
