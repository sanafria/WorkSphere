import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Body, Button, Card, Field, fmtDate, H, localDate, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';

export default function MenteeDetail() {
  const { usn } = useLocalSearchParams<{ usn: string }>();
  const prof = useApi<any>(`/faculty/me/mentees/${usn}`);
  const histPath = `/faculty/me/mentees/${usn}/history`;
  const hist = useApi<any[]>(histPath);
  const qc = useQueryClient();
  const toast = useToast();
  const [remarks, setRemarks] = useState('');
  const [actions, setActions] = useState('');
  const [saving, setSaving] = useState(false);
  const p = prof.data?.profile || prof.data?.student || prof.data || {};

  const add = async () => {
    if (!remarks.trim()) { toast('Enter session remarks', 'error'); return; }
    setSaving(true);
    try {
      await api(`/faculty/me/mentees/${usn}/remarks`, { method: 'POST', body: { remarks: remarks.trim(), action_points: actions.trim(), meeting_date: localDate() } });
      qc.invalidateQueries({ queryKey: [histPath] });
      qc.invalidateQueries({ queryKey: ['/faculty/me/mentees'] });
      setRemarks(''); setActions('');
      toast('Mentoring session recorded');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen back title={p.student_name || p.name || usn} subtitle={`${usn}${p.semester ? ` · Sem ${p.semester} ${p.section || ''}` : ''}`} refreshing={hist.isRefetching} onRefresh={() => { prof.refetch(); hist.refetch(); }} testID="mentee-detail-screen">
      <StateView loading={prof.isLoading} error={prof.error} onRetry={prof.refetch} />
      {!!(p.email || p.phone) && <Card testID="mentee-contact-card"><Muted>CONTACT</Muted><Body>{[p.email, p.phone].filter(Boolean).join(' · ')}</Body></Card>}
      <Card testID="mentee-remark-form">
        <H>Record a session</H>
        <Field label="Remarks" value={remarks} onChangeText={setRemarks} multiline placeholder="What was discussed" testID="mentee-remarks-input" />
        <Field label="Action points" value={actions} onChangeText={setActions} placeholder="Optional" testID="mentee-actions-input" />
        <Button title="Save session" onPress={add} loading={saving} testID="mentee-save-remark-button" />
      </Card>
      <Section title="History" />
      <StateView loading={hist.isLoading} error={hist.error} onRetry={hist.refetch} empty={!hist.isLoading && !list(hist.data).length} emptyText="No sessions recorded yet." emptyIcon="time-outline" />
      {list(hist.data).map((h, i) => (
        <Card key={h.remark_id || h.id || i} index={i} testID={`mentee-history-${i}`}>
          <Muted>{fmtDate(h.meeting_date || h.created_at)}</Muted>
          <Body>{h.remarks}</Body>
          {!!h.action_points && <Muted>Action: {h.action_points}</Muted>}
        </Card>
      ))}
    </Screen>
  );
}
