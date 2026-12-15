import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { api, useApi } from '@/src/api';
import { Badge, Button, Chips, localDate, Muted, Screen, StateView } from '@/src/components/ui';
import { DateField } from '@/src/components/DateField';
import { useToast } from '@/src/components/Toast';
import { colors, fonts, radius, spacing } from '@/src/theme';

const PERIODS = [
  'Period 1 (08:00 - 09:00)', 'Period 2 (09:00 - 10:00)', 'Period 3 (10:00 - 11:00)', 'Period 4 (11:15 - 12:15)',
  'Period 5 (12:15 - 13:15)', 'Period 6 (14:30 - 15:30)', 'Period 7 (15:30 - 16:30)',
];
const todayStr = () => localDate();

export default function MarkAttendance() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [date, setDate] = useState(todayStr());
  const [period, setPeriod] = useState(PERIODS[0]);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const path = valid ? `/faculty/subjects/${id}/daily-attendance?date=${date}&period_slot=${encodeURIComponent(period)}` : null;
  const q = useApi<any>(path);
  const qc = useQueryClient();
  const toast = useToast();
  const [status, setStatus] = useState<Record<string, 'Present' | 'Absent'>>({});
  const [saving, setSaving] = useState(false);
  const students: any[] = q.data?.students || [];

  const [synced, setSynced] = useState<any>(null);
  if (q.data && q.data !== synced) {
    setSynced(q.data);
    const m: Record<string, 'Present' | 'Absent'> = {};
    students.forEach((s) => { m[s.usn] = s.status === 'Absent' ? 'Absent' : 'Present'; });
    setStatus(m);
  }

  const absent = useMemo(() => Object.values(status).filter((v) => v === 'Absent').length, [status]);
  const flip = (usn: string) => { Haptics.selectionAsync().catch(() => {}); setStatus((s) => ({ ...s, [usn]: s[usn] === 'Absent' ? 'Present' : 'Absent' })); };
  const setAll = (v: 'Present' | 'Absent') => setStatus(Object.fromEntries(students.map((s) => [s.usn, v])));

  const save = async () => {
    setSaving(true);
    try {
      await api(`/faculty/subjects/${id}/daily-attendance`, { method: 'POST', body: { date, period_slot: period, records: students.map((s) => ({ usn: s.usn, status: status[s.usn] || 'Present' })) } });
      qc.invalidateQueries({ queryKey: [path] });
      qc.invalidateQueries({ queryKey: ['/faculty/me/subjects'] });
      toast(`Attendance saved · ${students.length - absent} present, ${absent} absent`);
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  const sub = q.data?.subject;
  return (
    <Screen back title={sub ? sub.name : 'Attendance'} subtitle={sub ? `${sub.code} · Sem ${sub.semester} ${sub.section}` : 'Daily attendance'} testID="mark-attendance-screen"
      stickyBelowHeader={<Chips value={period} onChange={setPeriod} testIDPrefix="period" options={PERIODS.map((p) => ({ key: p, label: p.replace(/ \(.*\)/, '') + ' · ' + p.match(/\((.*)\)/)?.[1] }))} />}
      footer={students.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.summary} testID="attendance-summary">{students.length - absent} present · {absent} absent</Text>
          <Button title={q.data?.is_recorded ? 'Update attendance' : 'Submit attendance'} onPress={save} loading={saving} testID="attendance-submit-button" />
        </View>
      ) : undefined}>
      <DateField label="Class date" value={date} onChange={setDate} max={localDate()} testID="attendance-date-input" />
      {q.data?.is_recorded && <Badge label={`Already recorded${q.data.marked_by ? ` by ${q.data.marked_by}` : ''} — you can edit`} tone="good" testID="attendance-recorded-badge" />}
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!!q.data && !students.length} emptyText="No students enrolled." />
      {students.length > 0 && (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title="All present" variant="secondary" style={{ flex: 1 }} onPress={() => setAll('Present')} testID="mark-all-present-button" />
          <Button title="All absent" variant="secondary" style={{ flex: 1 }} onPress={() => setAll('Absent')} testID="mark-all-absent-button" />
        </View>
      )}
      {students.length > 0 && <Muted>Tap a student to toggle Present / Absent.</Muted>}
      <View style={{ gap: spacing.sm }}>
        {students.map((s) => {
          const a = status[s.usn] === 'Absent';
          return (
            <Pressable key={s.usn} onPress={() => flip(s.usn)} testID={`attendance-student-${s.usn}`}
              style={[styles.row, a && { backgroundColor: colors.errorSoft, borderColor: colors.error }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{s.student_name}</Text>
                <Text style={styles.usn}>{s.usn}</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: a ? colors.error : colors.brandTertiary }]}>
                <Text style={[styles.pillText, { color: a ? colors.onError : colors.successText }]}>{a ? 'A' : 'P'}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, minHeight: 56 },
  name: { fontFamily: fonts.text, fontSize: 14, fontWeight: '600', color: colors.onSurface },
  usn: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  pill: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontFamily: fonts.text, fontWeight: '800', fontSize: 15 },
  summary: { fontFamily: fonts.text, fontWeight: '700', color: colors.onSurface, textAlign: 'center' },
});
