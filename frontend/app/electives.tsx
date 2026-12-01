import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { api, useApi } from '@/src/api';
import { Badge, Button, Card, H, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';
import { colors } from '@/src/theme';

export default function Electives() {
  const q = useApi<any>('/student/electives');
  const qc = useQueryClient();
  const toast = useToast();
  const d = q.data;
  const [sel, setSel] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [synced, setSynced] = useState<any>(null);
  if (d && d !== synced) { setSynced(d); setSel((d.selected_electives || []).map((s: any) => s.subject_id)); }
  const locked = d?.is_locked || d?.has_submitted;
  const toggle = (id: number) => !locked && setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const submit = async () => {
    if (!sel.length) { toast('Select at least one elective', 'error'); return; }
    setSaving(true);
    try { await api('/student/electives', { method: 'POST', body: { subject_ids: sel } }); qc.invalidateQueries({ queryKey: ['/student/electives'] }); toast('Electives submitted'); }
    catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const group = (title: string, items: any[] = []) => items.length > 0 && (
    <View style={{ gap: 12 }}>
      <Section title={title} />
      {items.map((s, i) => {
        const on = sel.includes(s.subject_id);
        return (
          <Pressable key={s.subject_id} onPress={() => toggle(s.subject_id)} testID={`elective-${s.code}`}>
            <Card index={i} style={on ? { borderColor: colors.brand, borderWidth: 2 } : undefined}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? colors.brand : colors.muted} />
                <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{s.name}</H><Muted>{s.code} · {s.credits} credits · {s.course_type}</Muted></View>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <Screen title="Electives" subtitle={d ? `Semester ${d.semester}` : 'Elective selection'} back refreshing={q.isRefetching} onRefresh={q.refetch} testID="electives-screen"
      footer={d?.eligible_for_electives && !locked ? <Button title={`Submit ${sel.length} selection(s)`} onPress={submit} loading={saving} testID="electives-submit-button" /> : undefined}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!!d && !d.eligible_for_electives} emptyText="Electives are not open for your semester." emptyIcon="layers-outline" />
      {locked && <Badge label="Your selection has been submitted" tone="good" testID="electives-locked-badge" />}
      {d?.eligible_for_electives && group('Program electives', d.program_electives)}
      {d?.eligible_for_electives && group('Open electives', d.open_electives)}
    </Screen>
  );
}
