import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { Badge, Body, Button, Card, fmtDate, H, Muted, Screen, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';

export default function ConcessionUpdates() {
  const q = useApi<any[]>('/concessions/faculty-pending');
  const qc = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  const items = q.data || [];
  const apply = async (id: number) => {
    setBusy(id);
    try { await api(`/concessions/${id}/update-attendance`, { method: 'POST' }); qc.invalidateQueries({ queryKey: ['/concessions/faculty-pending'] }); toast('Concession applied to attendance'); }
    catch (e: any) { toast(e.message, 'error'); } finally { setBusy(null); }
  };
  return (
    <Screen back title="Concession updates" subtitle="HOD-approved, awaiting attendance update" refreshing={q.isRefetching} onRefresh={q.refetch} testID="concession-updates-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="Nothing waiting for you." emptyIcon="checkmark-done-outline" />
      {items.map((c, i) => {
        const id = c.request_id || c.id;
        return (
          <Card key={id} index={i} testID={`concession-update-${id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{c.student_name || c.usn}</H><Muted>{c.usn} · {c.subject_name || c.subject_code}</Muted></View>
              <Badge label={c.status} />
            </View>
            <Muted>{fmtDate(c.from_date)} → {fmtDate(c.to_date)} · +{c.classes_to_add} classes</Muted>
            {!!c.reason && <Body>{c.reason}</Body>}
            <Button title="Apply to attendance" onPress={() => apply(id)} loading={busy === id} testID={`apply-concession-${id}`} />
          </Card>
        );
      })}
    </Screen>
  );
}
