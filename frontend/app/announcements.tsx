import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { Badge, Body, Button, Card, Chips, Field, fmtDate, H, IconButton, Muted, Screen, StateView } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';

const AUDIENCES = ['All', 'Students', 'Faculty'] as const;

export default function Announcements() {
  const { user } = useAuth();
  const canPost = user?.role === 'hod' || user?.role === 'admin';
  const q = useApi<any[]>('/notifications/announcements');
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [aud, setAud] = useState<(typeof AUDIENCES)[number]>('All');
  const [saving, setSaving] = useState(false);
  const items = q.data || [];

  const post = async () => {
    if (!title.trim() || !message.trim()) { toast('Title and message are required', 'error'); return; }
    setSaving(true);
    try {
      await api('/notifications/announcements', { method: 'POST', body: { title: title.trim(), message: message.trim(), target_audience: aud } });
      qc.invalidateQueries({ queryKey: ['/notifications/announcements'] });
      setOpen(false); setTitle(''); setMessage('');
      toast('Announcement published');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen title="Announcements" subtitle="Department notices" back refreshing={q.isRefetching} onRefresh={q.refetch} testID="announcements-screen"
      right={canPost ? <IconButton icon="add" onPress={() => setOpen(true)} testID="new-announcement-button" /> : undefined}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No announcements yet." emptyIcon="megaphone-outline" />
      {items.map((a, i) => (
        <Card key={a.announcement_id} index={i} testID={`announcement-item-${a.announcement_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1 }}>{a.title}</H><Badge label={a.target_audience || 'All'} tone="neutral" />
          </View>
          <Body>{a.message || a.body}</Body>
          <Muted>{a.published_by_name} · {fmtDate(a.published_at || a.created_at)}</Muted>
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="New announcement" testID="announcement-sheet">
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. IA3 Schedule" testID="announcement-title-input" />
        <Field label="Message" value={message} onChangeText={setMessage} multiline placeholder="Details for students and faculty" testID="announcement-message-input" />
        <Chips flush value={aud} onChange={setAud} testIDPrefix="announcement-audience" options={AUDIENCES.map((k) => ({ key: k, label: k }))} />
        <Button title="Publish" onPress={post} loading={saving} testID="announcement-publish-button" />
      </Sheet>
    </Screen>
  );
}
