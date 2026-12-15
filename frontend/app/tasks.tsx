import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { list } from '@/src/hooks';
import { Badge, Body, Button, Card, Chips, Field, fmtDate, H, IconButton, localDate, Muted, Screen, StateView } from '@/src/components/ui';
import { DateField } from '@/src/components/DateField';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors, radius } from '@/src/theme';

const PRIORITIES = ['Low', 'Medium', 'High'] as const;

export default function Tasks() {
  const { user } = useAuth();
  const isHod = user?.role === 'hod' || user?.role === 'admin';
  const path = isHod ? '/hod/tasks' : '/faculty/me/tasks';
  const q = useApi<any[]>(path);
  const fac = useApi<any[]>(isHod ? '/hod/faculty' : null);
  const qc = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [deadline, setDeadline] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>('Medium');
  const [saving, setSaving] = useState(false);
  const items = list(q.data);
  const refresh = () => qc.invalidateQueries({ queryKey: [path] });

  const setStatus = async (id: number, status: string) => {
    try { await api(`/faculty/me/tasks/${id}/status`, { method: 'PATCH', body: { status } }); refresh(); toast(`Marked ${status}`); }
    catch (e: any) { toast(e.message, 'error'); }
  };
  const create = async () => {
    if (!title.trim() || !assignee || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) { toast('Title, faculty and deadline (YYYY-MM-DD) are required', 'error'); return; }
    setSaving(true);
    try {
      await api('/hod/tasks', { method: 'POST', body: { title: title.trim(), description: desc.trim(), assigned_faculty_id: assignee, priority, deadline } });
      refresh(); setOpen(false); setTitle(''); setDesc(''); setDeadline(''); setAssignee('');
      toast('Task assigned');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen back title="Tasks" subtitle={isHod ? 'Assign & track department tasks' : 'Tasks assigned to you'} refreshing={q.isRefetching} onRefresh={q.refetch} testID="tasks-screen"
      right={isHod ? <IconButton icon="add" onPress={() => setOpen(true)} testID="new-task-button" /> : undefined}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No tasks right now." emptyIcon="checkbox-outline" />
      {items.map((t, i) => (
        <Card key={t.task_id} index={i} testID={`task-${t.task_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1, fontSize: 15 }}>{t.title}</H>
            <Badge label={t.is_overdue ? 'Overdue' : t.status} />
          </View>
          {!!t.description && <Body>{t.description}</Body>}
          <Muted>{[t.priority && `${t.priority} priority`, `Due ${fmtDate(t.deadline)}`, isHod && (t.assigned_faculty_name || t.faculty_name || t.assigned_to)].filter(Boolean).join(' · ')}</Muted>
          {!isHod && t.status !== 'Completed' && t.status !== 'Approved' && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {t.status !== 'In Progress' && <Button title="Start" variant="secondary" style={{ flex: 1 }} onPress={() => setStatus(t.task_id, 'In Progress')} testID={`task-start-${t.task_id}`} />}
              <Button title="Mark complete" style={{ flex: 1 }} onPress={() => setStatus(t.task_id, 'Completed')} testID={`task-complete-${t.task_id}`} />
            </View>
          )}
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Assign a task" testID="task-sheet">
        <Field label="Title" value={title} onChangeText={setTitle} testID="task-title-input" />
        <Field label="Description" value={desc} onChangeText={setDesc} multiline testID="task-desc-input" />
        <DateField label="Deadline" value={deadline} onChange={setDeadline} min={localDate()} testID="task-deadline-input" />
        <Chips flush value={priority} onChange={setPriority} testIDPrefix="task-priority" options={PRIORITIES.map((p) => ({ key: p, label: p }))} />
        <Muted>Assign to</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {list(fac.data).map((f) => (
            <Pressable key={f.faculty_id} onPress={() => setAssignee(f.faculty_id)} testID={`task-assignee-${f.faculty_id}`}
              style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: assignee === f.faculty_id ? colors.brand : colors.border, backgroundColor: assignee === f.faculty_id ? colors.brandSoft : colors.surfaceSecondary }}>
              <Muted style={assignee === f.faculty_id ? { color: colors.brand, fontWeight: '700' } : undefined}>{f.name}</Muted>
            </Pressable>
          ))}
        </View>
        <Button title="Assign task" onPress={create} loading={saving} testID="task-create-button" />
      </Sheet>
    </Screen>
  );
}
