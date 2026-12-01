import React from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { Badge, Body, Button, Card, fmtDate, Muted, Screen, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';
import { colors } from '@/src/theme';

export default function Notifications() {
  const q = useApi<any>('/notifications/my-notifications');
  const qc = useQueryClient();
  const toast = useToast();
  const items: any[] = q.data?.notifications || [];
  const refresh = () => qc.invalidateQueries({ queryKey: ['/notifications/my-notifications'] });
  const markAll = async () => {
    try { await api('/notifications/mark-all-read', { method: 'POST' }); refresh(); toast('All notifications marked as read'); }
    catch (e: any) { toast(e.message, 'error'); }
  };
  const markOne = async (id: number) => { try { await api(`/notifications/${id}/read`, { method: 'PATCH' }); refresh(); } catch (e: any) { toast(e.message, 'error'); } };
  return (
    <Screen title="Notifications" subtitle={`${q.data?.unread_count ?? 0} unread`} back refreshing={q.isRefetching} onRefresh={q.refetch} testID="notifications-screen">
      {items.some((n) => !n.is_read) && <Button title="Mark all as read" variant="secondary" icon="checkmark-done" onPress={markAll} testID="mark-all-read-button" />}
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="You're all caught up." emptyIcon="notifications-off-outline" />
      {items.map((n, i) => (
        <Card key={n.notification_id} index={i} onPress={!n.is_read ? () => markOne(n.notification_id) : undefined} testID={`notification-${n.notification_id}`}
          style={!n.is_read ? { borderLeftWidth: 3, borderLeftColor: colors.brand } : undefined}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Badge label={String(n.event || 'Update').replace(/_/g, ' ')} tone={n.is_read ? 'neutral' : 'brand'} />
            <Muted>{fmtDate(n.created_at)}</Muted>
          </View>
          <Body>{n.message}</Body>
          {!n.is_read && <Muted>Tap to mark as read</Muted>}
        </Card>
      ))}
    </Screen>
  );
}
