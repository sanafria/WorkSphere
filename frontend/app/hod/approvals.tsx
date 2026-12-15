import React, { useState } from 'react';
import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Body, Button, Card, Chips, Field, fmtDate, H, Muted, Screen, StateView } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { downloadAndShare } from '@/src/utils/download';

type F = 'Pending' | 'Approved' | 'Rejected' | 'all';

export default function Approvals() {
  const q = useApi<any[]>('/hod/concessions');
  const review = usePathname() === '/concession-review';
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState<F>('Pending');
  const [sel, setSel] = useState<{ c: any; mode: 'approve' | 'reject' } | null>(null);
  const [classes, setClasses] = useState('4');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const viewCert = async (c: any) => {
    const id = c.request_id || c.id;
    setViewing(id);
    try { await downloadAndShare(`/concessions/${id}/certificate`, `certificate_${c.usn}_${id}.pdf`, 'application/pdf', true); }
    catch (e: any) { toast(e.message || 'Certificate not available', 'error'); } finally { setViewing(null); }
  };
  const all = list(q.data);
  const items = all.filter((c) => f === 'all' || String(c.status).toLowerCase().startsWith(f.toLowerCase()));

  const decide = async () => {
    if (!sel) return;
    const id = sel.c.request_id || sel.c.id;
    if (sel.mode === 'reject' && !remarks.trim()) { toast('A rejection reason is required', 'error'); return; }
    setSaving(true);
    try {
      await api(`/hod/concessions/${id}/${sel.mode}`, { method: 'PATCH', body: sel.mode === 'approve' ? { classes_to_add: parseInt(classes, 10) || 0, remarks: remarks.trim() || 'Approved by HOD' } : { remarks: remarks.trim() } });
      qc.invalidateQueries({ queryKey: ['/hod/concessions'] });
      qc.invalidateQueries({ queryKey: ['/hod/overview'] });
      toast(sel.mode === 'approve' ? 'Concession approved' : 'Concession rejected');
      setSel(null); setRemarks(''); setClasses('4');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen title={review ? 'Concession review' : 'Approvals'} back={review} tab={!review} refreshing={q.isRefetching} onRefresh={q.refetch} testID="hod-approvals-screen"
      stickyBelowHeader={<Chips value={f} onChange={setF} testIDPrefix="approval-filter" options={[{ key: 'Pending', label: 'Pending' }, { key: 'Approved', label: 'Approved' }, { key: 'Rejected', label: 'Rejected' }, { key: 'all', label: 'All' }]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText={`No ${f === 'all' ? '' : f.toLowerCase() + ' '}concession requests.`} emptyIcon="medkit-outline" />
      {items.map((c, i) => {
        const id = c.request_id || c.id;
        return (
          <Card key={id} index={i} testID={`approval-${id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{c.student_name || c.usn}</H><Muted>{c.usn} · {c.subject_name || c.subject_code}</Muted></View>
              <Badge label={c.status} />
            </View>
            <Muted>{fmtDate(c.from_date)} → {fmtDate(c.to_date)}</Muted>
            {!!c.reason && <Body>{c.reason}</Body>}
            {c.certificate_path !== null && <Button title="View certificate" icon="document-attach-outline" variant="secondary" loading={viewing === id} onPress={() => viewCert(c)} testID={`view-certificate-${id}`} />}
            {/pending/i.test(c.status) && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button title="Reject" variant="secondary" style={{ flex: 1 }} onPress={() => setSel({ c, mode: 'reject' })} testID={`reject-${id}`} />
                <Button title="Approve" style={{ flex: 1 }} onPress={() => setSel({ c, mode: 'approve' })} testID={`approve-${id}`} />
              </View>
            )}
          </Card>
        );
      })}
      <Sheet visible={!!sel} onClose={() => setSel(null)} title={sel?.mode === 'approve' ? 'Approve concession' : 'Reject concession'} testID="approval-sheet">
        <Muted>{sel?.c.student_name} · {sel?.c.subject_name || sel?.c.subject_code}</Muted>
        {sel && <Button title="View medical certificate" icon="eye-outline" variant="secondary" loading={viewing === (sel.c.request_id || sel.c.id)} onPress={() => viewCert(sel.c)} testID="approval-view-certificate" />}
        {sel?.mode === 'approve' && <Field label="Classes to add" value={classes} onChangeText={setClasses} keyboardType="number-pad" testID="approval-classes-input" />}
        <Field label={sel?.mode === 'approve' ? 'Remarks (optional)' : 'Reason (required)'} value={remarks} onChangeText={setRemarks} multiline testID="approval-remarks-input" />
        <Button title={sel?.mode === 'approve' ? 'Approve' : 'Reject'} variant={sel?.mode === 'approve' ? 'primary' : 'danger'} onPress={decide} loading={saving} testID="approval-confirm-button" />
      </Sheet>
    </Screen>
  );
}
