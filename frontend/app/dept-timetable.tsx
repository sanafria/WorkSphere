import React, { useState } from 'react';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Chips, Screen, StateView } from '@/src/components/ui';
import { TimetableList } from '@/src/components/Timetable';

const SEMS = ['1', '3', '5', '7'];

export default function DeptTimetable() {
  const q = useApi<any[]>('/hod/timetable');
  const [sem, setSem] = useState('5');
  const [sec, setSec] = useState('A');
  const all = list(q.data);
  const secs = Array.from(new Set(all.filter((e) => String(e.semester) === sem).map((e) => e.section))).sort();
  const entries = all.filter((e) => String(e.semester) === sem && (!secs.length || e.section === (secs.includes(sec) ? sec : secs[0])));
  return (
    <Screen back title="Department timetable" subtitle={`Semester ${sem}${secs.length ? ` · Section ${secs.includes(sec) ? sec : secs[0]}` : ''}`} refreshing={q.isRefetching} onRefresh={q.refetch} testID="dept-timetable-screen"
      stickyBelowHeader={<>
        <Chips value={sem} onChange={setSem} testIDPrefix="tt-sem" options={SEMS.map((s) => ({ key: s, label: `Sem ${s}` }))} />
        {secs.length > 1 && <Chips value={secs.includes(sec) ? sec : secs[0]} onChange={setSec} testIDPrefix="tt-sec" options={secs.map((s) => ({ key: s, label: `Section ${s}` }))} />}
      </>}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !entries.length} emptyText="No timetable entries for this semester." emptyIcon="calendar-outline" />
      <TimetableList entries={entries} />
    </Screen>
  );
}
