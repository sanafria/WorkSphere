import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/src/api';
import { uploadForm, PickedFile } from '@/src/utils/upload';
import { FilePick } from '@/src/components/FilePick';
import { useStudentOverview } from '@/src/hooks';
import { Badge, Body, Button, Card, Field, fmtDate, H, IconButton, Muted, Screen, StateView, styles as ui } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors } from '@/src/theme';

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export default function Concessions() {
  const q = useApi<any[]>('/concessions/my-requests');
  const o = useStudentOverview();
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState<number | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [cert, setCert] = useState<PickedFile | null>(null);
  const subjects: any[] = o.data?.subject_table || [];
  const items = q.data || [];

  const submit = async () => {
    if (!subject || !isDate(from) || !isDate(to) || !reason.trim()) { toast('Choose a subject, enter dates as YYYY-MM-DD and a reason', 'error'); return; }
    if (from > to) { toast('From date must be on or before To date', 'error'); return; }
    if (!cert) { toast('Attach your medical certificate', 'error'); return; }
    setSaving(true);
    try {
      await uploadForm('/concessions/apply', 'certificate', cert, { subject_id: subject, from_date: from, to_date: to, reason: reason.trim() });
      qc.invalidateQueries({ queryKey: ['/concessions/my-requests'] });
      setOpen(false); setReason(''); setFrom(''); setTo(''); setSubject(null); setCert(null);
      toast('Concession request submitted to HOD');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen title="Concessions" subtitle="Medical attendance concessions" back refreshing={q.isRefetching} onRefresh={q.refetch} testID="concessions-screen"
      right={<IconButton icon="add" onPress={() => setOpen(true)} testID="apply-concession-button" />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No concession requests yet. Tap + to apply." emptyIcon="medkit-outline" />
      {items.map((c, i) => (
        <Card key={c.request_id || c.id || i} index={i} testID={`concession-${c.request_id || c.id || i}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1, fontSize: 15 }}>{c.subject_name || c.subject_code || 'Subject'}</H><Badge label={c.status} />
          </View>
          <Muted>{fmtDate(c.from_date)} → {fmtDate(c.to_date)}{c.classes_to_add ? ` · +${c.classes_to_add} classes` : ''}</Muted>
          <Body>{c.reason}</Body>
          {!!c.decision_reason && <Muted>Decision: {c.decision_reason}</Muted>}
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Apply for concession" testID="concession-sheet">
        <Muted>Subject</Muted>
        <ScrollView style={[ui.card, { padding: 0, gap: 0, maxHeight: 200 }]} nestedScrollEnabled testID="concession-subject-list">
          {subjects.map((s) => (
              <Pressable key={s.course_id} onPress={() => setSubject(s.course_id)} testID={`concession-subject-${s.course_code}`}
                style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: subject === s.course_id ? colors.brandSoft : 'transparent' }}>
                <Body numberOfLines={1} style={subject === s.course_id ? { color: colors.brand, fontWeight: '700' } : undefined}>{s.course_name}</Body>
              </Pressable>
            ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="From (YYYY-MM-DD)" value={from} onChangeText={setFrom} placeholder="2026-12-01" testID="concession-from-input" /></View>
          <View style={{ flex: 1 }}><Field label="To (YYYY-MM-DD)" value={to} onChangeText={setTo} placeholder="2026-12-03" testID="concession-to-input" /></View>
        </View>
        <Field label="Reason" value={reason} onChangeText={setReason} multiline placeholder="Medical reason" testID="concession-reason-input" />
        <FilePick pdfOnly label="Medical certificate (required)" value={cert} onChange={setCert} testID="concession-certificate" />
        <Button title="Submit request" onPress={submit} loading={saving} testID="concession-submit-button" />
      </Sheet>
    </Screen>
  );
}
