import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '@/src/auth';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Body, Card, fmtDate, H, Muted, Screen, StateView } from '@/src/components/ui';

export default function Meetings() {
  const { user } = useAuth();
  const q = useApi<any[]>(user?.role === 'faculty' ? '/faculty/me/meetings' : '/hod/meetings');
  const [open, setOpen] = useState<number | null>(null);
  const items = list(q.data);
  return (
    <Screen back title="Meetings" subtitle="Department meetings & minutes" refreshing={q.isRefetching} onRefresh={q.refetch} testID="meetings-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No meetings scheduled." emptyIcon="chatbubbles-outline" />
      {items.map((m, i) => {
        const expanded = open === m.meeting_id;
        return (
          <Pressable key={m.meeting_id} onPress={() => setOpen(expanded ? null : m.meeting_id)} testID={`meeting-${m.meeting_id}`}>
            <Card index={i}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <H style={{ flex: 1, fontSize: 15 }}>{m.title}</H>
                {!!m.status && <Badge label={m.status} />}
              </View>
              <Muted>{fmtDate(m.meeting_date)} · {m.start_time}–{m.end_time} · {m.venue}</Muted>
              {!!m.meeting_called_by && <Muted>Called by {m.meeting_called_by}</Muted>}
              {expanded && (
                <>
                  {!!m.agenda && <><Muted>AGENDA</Muted><Body>{m.agenda}</Body></>}
                  {!!m.minutes && <><Muted>MINUTES</Muted><Body>{m.minutes}</Body></>}
                  {list(m.deliberations).map((d, j) => <Body key={j}>• {typeof d === 'string' ? d : d.matter || d.point || d.text || d.topic || JSON.stringify(d)}</Body>)}
                  {!!m.decisions && <><Muted>DECISIONS</Muted><Body>{m.decisions}</Body></>}
                  {list(m.members_present).length > 0 && <Muted>{list(m.members_present).length} members present</Muted>}
                </>
              )}
              {(m.total_action_items ?? m.action_items_count) > 0 && <Muted>{m.total_action_items ?? m.action_items_count} action item(s)</Muted>}
              <Muted>{expanded ? 'Tap to collapse' : 'Tap for agenda & minutes'}</Muted>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
