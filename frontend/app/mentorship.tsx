import React from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { useStudentOverview } from '@/src/hooks';
import { Badge, Body, Button, Card, fmtDate, H, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';

export default function Mentorship() {
  const o = useStudentOverview();
  const q = useApi<any[]>('/student/mentorship-records');
  const d = useApi<any>('/student/mentorship-details');
  const qc = useQueryClient();
  const toast = useToast();
  const p = o.data?.profile;
  const records = q.data || [];
  const sign = async (id: number) => {
    try { await api(`/student/mentorship-records/${id}/sign`, { method: 'POST' }); qc.invalidateQueries({ queryKey: ['/student/mentorship-records'] }); toast('Record signed'); }
    catch (e: any) { toast(e.message, 'error'); }
  };
  const det = d.data || {};
  return (
    <Screen title="Mentorship" subtitle="Your mentor & mentoring records" back refreshing={q.isRefetching} onRefresh={() => { q.refetch(); d.refetch(); }} testID="mentorship-screen">
      <Card testID="mentorship-mentor-card">
        <Muted>MENTOR</Muted>
        <H>{p?.mentor_name || 'Not assigned yet'}</H>
        {!!p?.mentor_email && <Muted>{p.mentor_email}</Muted>}
      </Card>
      {d.data && (
        <Card testID="mentorship-details-card">
          <Muted>PROFILE ON RECORD</Muted>
          <Body>Contact: {det.contact_numbers || '—'}</Body>
          <Body>Father: {det.father_name || '—'} {det.father_contact ? `· ${det.father_contact}` : ''}</Body>
          <Body>Mother: {det.mother_name || '—'} {det.mother_contact ? `· ${det.mother_contact}` : ''}</Body>
          <Muted>Update full details from the web portal.</Muted>
        </Card>
      )}
      <Section title="Mentoring records" />
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !records.length} emptyText="No mentoring sessions recorded yet." emptyIcon="people-outline" />
      {records.map((r, i) => {
        const id = r.record_id || r.id;
        const signed = r.student_signed || r.is_signed || r.student_signature;
        return (
          <Card key={id || i} index={i} testID={`mentorship-record-${id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <H style={{ fontSize: 15 }}>{fmtDate(r.meeting_date || r.date || r.created_at)}</H>
              <Badge label={signed ? 'Signed' : 'Awaiting signature'} tone={signed ? 'good' : 'warn'} />
            </View>
            {!!(r.remarks || r.discussion) && <Body>{r.remarks || r.discussion}</Body>}
            {!!r.action_points && <Muted>Action: {r.action_points}</Muted>}
            {!signed && id && <Button title="Sign record" variant="secondary" icon="create-outline" onPress={() => sign(id)} testID={`sign-record-${id}`} />}
          </Card>
        );
      })}
    </Screen>
  );
}
