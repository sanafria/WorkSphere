import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { Badge, Button, Card, Muted, Screen, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';
import { colors, fonts, radius, spacing } from '@/src/theme';

const COLS = [{ k: 'ia1', l: 'IA1', max: 50 }, { k: 'ia2', l: 'IA2', max: 50 }, { k: 'ia3', l: 'IA3', max: 50 }, { k: 'cta', l: 'CTA', max: 20 }] as const;
type Marks = Record<string, Record<string, string>>;

export default function CieEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const path = `/faculty/subjects/${id}/cie`;
  const q = useApi<any>(path);
  const qc = useQueryClient();
  const toast = useToast();
  const [marks, setMarks] = useState<Marks>({});
  const [saving, setSaving] = useState(false);
  const students: any[] = q.data?.students || [];

  const [synced, setSynced] = useState<any>(null);
  if (q.data && q.data !== synced) {
    setSynced(q.data);
    const m: Marks = {};
    students.forEach((s) => { m[s.usn] = Object.fromEntries(COLS.map((c) => [c.k, String(s[c.k] ?? 0)])); });
    setMarks(m);
  }

  const set = (usn: string, k: string, v: string) => setMarks((m) => ({ ...m, [usn]: { ...m[usn], [k]: v.replace(/[^0-9.]/g, '') } }));

  const save = async () => {
    for (const s of students) for (const c of COLS) {
      const v = parseFloat(marks[s.usn]?.[c.k] || '0');
      if (v < 0 || v > c.max) { toast(`${s.usn}: ${c.l} must be 0–${c.max}`, 'error'); return; }
    }
    setSaving(true);
    try {
      await api(path, { method: 'POST', body: { records: students.map((s) => ({ usn: s.usn, ...Object.fromEntries(COLS.map((c) => [c.k, parseFloat(marks[s.usn]?.[c.k] || '0') || 0])) })) } });
      qc.invalidateQueries({ queryKey: [path] });
      toast('CIE marks saved');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  const sub = q.data?.subject;
  return (
    <Screen back title={sub ? sub.name : 'CIE Marks'} subtitle={sub ? `${sub.code} · Sem ${sub.semester} ${sub.section} · IA out of 50, CTA out of 20` : 'Continuous internal evaluation'} testID="cie-entry-screen"
      footer={students.length > 0 ? <Button title="Save CIE marks" onPress={save} loading={saving} testID="cie-save-button" /> : undefined}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!!q.data && !students.length} emptyText="No students enrolled." />
      {students.map((s, i) => (
        <Card key={s.usn} index={i} testID={`cie-student-${s.usn}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><Text style={styles.name} numberOfLines={1}>{s.student_name}</Text><Muted>{s.usn} · CIE {s.calculated_cie}</Muted></View>
            <Badge label={s.eligibility_status} />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {COLS.map((c) => (
              <View key={c.k} style={{ flex: 1, gap: 2 }}>
                <Muted>{c.l}</Muted>
                <TextInput value={marks[s.usn]?.[c.k] ?? ''} onChangeText={(v) => set(s.usn, c.k, v)} keyboardType="decimal-pad" style={styles.input} testID={`cie-${c.k}-${s.usn}`} selectTextOnFocus />
              </View>
            ))}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.text, fontSize: 14, fontWeight: '600', color: colors.onSurface },
  input: { height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, textAlign: 'center', fontFamily: fonts.text, fontSize: 15, color: colors.onSurface },
});
