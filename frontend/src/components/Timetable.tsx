import React from 'react';
import { View } from 'react-native';
import { Badge, Card, H, Muted, Screen, Section, StateView } from '@/src/components/ui';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function TimetableList({ entries, onPress }: { entries: any[]; onPress?: (e: any) => void }) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  return (
    <>
      {DAYS.map((d) => {
        const list = entries.filter((e) => e.day_of_week === d).sort((a, b) => String(a.start_time || a.time_slot).localeCompare(String(b.start_time || b.time_slot)));
        if (!list.length) return null;
        return (
          <View key={d} style={{ gap: 12 }}>
            <Section title={d} action={d === today ? <Badge label="Today" tone="brand" /> : undefined} />
            {list.map((e, i) => (
              <Card key={e.entry_id ?? `${d}-${i}`} index={i} testID={`timetable-entry-${e.entry_id ?? i}`} onPress={onPress ? () => onPress(e) : undefined}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <H style={{ fontSize: 15, flex: 1 }}>{e.subject_name || e.subject_code}</H>
                  <Badge label={e.time_slot || `${e.start_time} - ${e.end_time}`} tone="neutral" />
                </View>
                <Muted>{[e.subject_code, e.room_number, e.batch, e.faculty_name, e.semester ? `Sem ${e.semester}${e.section ? ` ${e.section}` : ''}` : null].filter(Boolean).join(' · ')}</Muted>
                {onPress && e.is_published === false && <Badge label="Draft · not published" tone="warn" />}
              </Card>
            ))}
          </View>
        );
      })}
    </>
  );
}

export function TimetableScreen({ q, title, subtitle, tab, back }: { q: any; title: string; subtitle: string; tab?: boolean; back?: boolean }) {
  const entries: any[] = Array.isArray(q.data) ? q.data : q.data?.entries || q.data?.timetable || [];
  return (
    <Screen title={title} subtitle={subtitle} tab={tab} back={back} refreshing={q.isRefetching} onRefresh={q.refetch} testID="timetable-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && entries.length === 0} emptyText="No published timetable yet." emptyIcon="calendar-outline" />
      <TimetableList entries={entries} />
    </Screen>
  );
}
