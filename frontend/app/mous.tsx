import React, { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { list } from '@/src/hooks';
import { Badge, Body, Card, fmtDate, H, Muted, Screen, StateView } from '@/src/components/ui';

export default function Mous() {
  const { user } = useAuth();
  const q = useApi<any[]>(user?.role === 'hod' ? '/hod/mous' : '/mous');
  const [open, setOpen] = useState<number | null>(null);
  const items = list(q.data);
  return (
    <Screen back title="MoUs" subtitle="Industry & academic partnerships" refreshing={q.isRefetching} onRefresh={q.refetch} testID="mous-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No MoUs recorded." emptyIcon="document-attach-outline" />
      {items.map((m, i) => {
        const ex = open === m.mou_id;
        return (
          <Card key={m.mou_id} index={i} onPress={() => setOpen(ex ? null : m.mou_id)} testID={`mou-${m.mou_id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{m.partner_organization}</H><Muted>{m.mou_number}</Muted></View><Badge label={m.expiry_date && new Date(m.expiry_date) < new Date() ? 'Expired' : m.status} />
            </View>
            <Muted>Effective {fmtDate(m.effective_date)} · valid {m.validity_years} yr · expires {fmtDate(m.expiry_date)}</Muted>
            {ex && <>
              <Body>{m.title}</Body>
              {!!m.scope_of_work && <><Muted>SCOPE</Muted><Body>{Array.isArray(m.scope_of_work) ? m.scope_of_work.join('\n• ') : m.scope_of_work}</Body></>}
              <Muted>Partner contact: {m.partner_contact_person} ({m.partner_position}) · {m.partner_email} · {m.partner_phone}</Muted>
              <Muted>Coordinator: {m.coordinator_name} · {m.coordinator_email}</Muted>
              {!!m.financial_terms && <Muted>Financial terms: {typeof m.financial_terms === 'string' ? m.financial_terms : JSON.stringify(m.financial_terms)}</Muted>}
            </>}
            <Muted>{ex ? 'Tap to collapse' : 'Tap for details'}</Muted>
          </Card>
        );
      })}
    </Screen>
  );
}
