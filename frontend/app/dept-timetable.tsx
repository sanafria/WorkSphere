import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { list } from '@/src/hooks';
import { FacultyPicker } from '@/src/components/FacultyPicker';
import { Body, Button, Chips, Field, IconButton, Muted, Screen, StateView, styles as ui } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { TimetableList } from '@/src/components/Timetable';
import { colors, spacing } from '@/src/theme';

const SEMS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DEFAULT_SLOTS = ['08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00', '11:15 - 12:15', '12:15 - 13:15', '14:30 - 15:30', '15:30 - 16:30'];
const PATH = '/hod/timetable';

type Form = { entry?: any; subjectKey: string; faculty: string; day: string; slot: string; room: string; batch: string };

export default function DeptTimetable() {
  const { user } = useAuth();
  const canEdit = user?.role === 'hod' || user?.role === 'admin';
  const q = useApi<any[]>(PATH);
  const subs = useApi<any[]>(canEdit ? '/hod/subjects' : null);
  const qc = useQueryClient();
  const toast = useToast();
  const [sem, setSem] = useState('5');
  const [sec, setSec] = useState('A');
  const [form, setForm] = useState<Form | null>(null);
  const [del, setDel] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const all = list(q.data);
  const secs = Array.from(new Set([...all.filter((e) => String(e.semester) === sem).map((e) => e.section), ...list(subs.data).filter((s) => String(s.semester) === sem).map((s) => s.section)].filter(Boolean))).sort();
  const curSec = secs.includes(sec) ? sec : secs[0] || 'A';
  const entries = all.filter((e) => String(e.semester) === sem && e.section === curSec);
  const drafts = entries.filter((e) => e.is_published === false).length;
  const slots = Array.from(new Set([...DEFAULT_SLOTS, ...all.map((e) => e.time_slot).filter(Boolean)])).sort();
  const semSubjects = list(subs.data).filter((s) => String(s.semester) === sem && (!s.section || s.section === curSec));
  const set = (p: Partial<Form>) => setForm((f) => (f ? { ...f, ...p } : f));
  const refresh = () => qc.invalidateQueries({ queryKey: [PATH] });

  const openNew = () => setForm({ subjectKey: '', faculty: '', day: 'Monday', slot: slots[0], room: '', batch: 'All' });
  const openEdit = (e: any) => setForm({ entry: e, subjectKey: String(e.subject_id), faculty: e.faculty_id || '', day: e.day_of_week, slot: e.time_slot, room: e.room_number || '', batch: e.batch || 'All' });

  const save = async () => {
    if (!form) return;
    const s = semSubjects.find((x) => String(x.subject_id) === form.subjectKey) || (form.entry && { subject_id: form.entry.subject_id });
    if (!s || !form.faculty || !form.day || !form.slot) { toast('Choose subject, faculty, day and time slot', 'error'); return; }
    const [start, end] = form.slot.split('-').map((x) => x.trim());
    const body = {
      semester: Number(sem), section: curSec, subject_id: s.subject_id, faculty_id: form.faculty,
      assistant_faculty_id: form.entry?.assistant_faculty_id || null, batch: form.batch || 'All', day_of_week: form.day,
      start_time: start, end_time: end, time_slot: form.slot, room_number: form.room.trim() || null,
      academic_year: form.entry?.academic_year || s.academic_year || '2026-2027', is_published: form.entry ? form.entry.is_published : false,
    };
    setSaving(true);
    try {
      if (form.entry) await api(`${PATH}/${form.entry.entry_id}`, { method: 'PUT', body });
      else await api(PATH, { method: 'POST', body });
      refresh(); toast(form.entry ? 'Class moved / updated' : 'Class added as draft'); setForm(null);
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const remove = async () => {
    setSaving(true);
    try { await api(`${PATH}/${form!.entry.entry_id}`, { method: 'DELETE' }); refresh(); toast('Class removed'); setDel(false); setForm(null); }
    catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const publish = async () => {
    setSaving(true);
    try { await api(`${PATH}/publish`, { method: 'PATCH', body: { semester: Number(sem), section: curSec, academic_year: entries[0]?.academic_year || '2026-2027' } }); refresh(); toast(`Sem ${sem} ${curSec} timetable published`); setPublishOpen(false); }
    catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen back title="Department timetable" subtitle={`Semester ${sem} · Section ${curSec}${canEdit ? ` · ${drafts} draft(s)` : ''}`} refreshing={q.isRefetching} onRefresh={q.refetch} testID="dept-timetable-screen"
      right={canEdit ? <IconButton icon="add" onPress={openNew} testID="timetable-add-button" /> : undefined}
      stickyBelowHeader={<>
        <Chips value={sem} onChange={setSem} testIDPrefix="tt-sem" options={SEMS.map((s) => ({ key: s, label: `Sem ${s}` }))} />
        {secs.length > 1 && <Chips value={curSec} onChange={setSec} testIDPrefix="tt-sec" options={secs.map((s) => ({ key: s, label: `Section ${s}` }))} />}
      </>}
      footer={canEdit && entries.length > 0 ? <Button title={drafts ? `Publish ${drafts} draft change(s)` : 'Publish timetable'} icon="cloud-done-outline" onPress={() => setPublishOpen(true)} testID="timetable-publish-button" /> : undefined}>
      {canEdit && <Muted>Tap a class to move it to another day or slot, change faculty or room.</Muted>}
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !entries.length} emptyText="No classes for this semester yet." emptyIcon="calendar-outline" />
      <TimetableList entries={entries} onPress={canEdit ? openEdit : undefined} />

      <Sheet visible={!!form && !del} onClose={() => setForm(null)} title={form?.entry ? 'Edit / move class' : `Add class · Sem ${sem} ${curSec}`} testID="timetable-form-sheet">
        {form?.entry ? (
          <Body>{form.entry.subject_code} · {form.entry.subject_name}</Body>
        ) : (
          <>
            <Muted>Subject</Muted>
            <ScrollView style={[ui.card, { padding: 0, gap: 0, maxHeight: 180 }]} nestedScrollEnabled testID="timetable-subject-list">
              {semSubjects.length === 0 && <Muted style={{ padding: spacing.md }}>No subjects configured for this semester.</Muted>}
              {semSubjects.map((s) => {
                const on = form?.subjectKey === String(s.subject_id);
                return (
                  <Pressable key={s.subject_id} onPress={() => set({ subjectKey: String(s.subject_id), faculty: form?.faculty || s.assigned_faculty_id || '' })} testID={`timetable-subject-${s.subject_id}`}
                    style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: on ? colors.brandSoft : 'transparent' }}>
                    <Body numberOfLines={1} style={on ? { color: colors.brand, fontWeight: '700' } : undefined}>{s.code} · {s.name}</Body>
                    <Muted>{s.assigned_faculty_name || 'No faculty assigned'}</Muted>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}
        <Muted>Day</Muted>
        <Chips flush value={form?.day || 'Monday'} onChange={(v) => set({ day: v })} testIDPrefix="timetable-day" options={DAYS.map((d) => ({ key: d, label: d.slice(0, 3) }))} />
        <Muted>Time slot</Muted>
        <Chips flush value={form?.slot || slots[0]} onChange={(v) => set({ slot: v })} testIDPrefix="timetable-slot" options={slots.map((s) => ({ key: s, label: s }))} />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}><Field label="Room" value={form?.room || ''} onChangeText={(v) => set({ room: v })} placeholder="e.g. Hall 32" testID="timetable-room-input" /></View>
          <View style={{ flex: 1 }}><Field label="Batch" value={form?.batch || ''} onChangeText={(v) => set({ batch: v })} placeholder="All / B1" testID="timetable-batch-input" /></View>
        </View>
        <Muted>Faculty</Muted>
        <FacultyPicker value={form?.faculty || ''} onChange={(v) => set({ faculty: v })} testID="timetable-faculty" />
        <Button title={form?.entry ? 'Save changes' : 'Add class'} onPress={save} loading={saving} testID="timetable-save-button" />
        {form?.entry && <Button title="Remove class" variant="secondary" onPress={() => setDel(true)} testID="timetable-remove-button" />}
      </Sheet>

      <Sheet visible={del} onClose={() => setDel(false)} title="Remove this class?" testID="timetable-remove-sheet">
        <Muted>{form?.entry?.subject_name} on {form?.entry?.day_of_week} {form?.entry?.time_slot} will be removed.</Muted>
        <Button title="Remove" variant="danger" onPress={remove} loading={saving} testID="timetable-remove-confirm" />
        <Button title="Cancel" variant="secondary" onPress={() => setDel(false)} testID="timetable-remove-cancel" />
      </Sheet>

      <Sheet visible={publishOpen} onClose={() => setPublishOpen(false)} title={`Publish Sem ${sem} ${curSec}?`} testID="timetable-publish-sheet">
        <Muted>Students and faculty will see the updated timetable immediately ({entries.length} classes).</Muted>
        <Button title="Publish" onPress={publish} loading={saving} testID="timetable-publish-confirm" />
        <Button title="Cancel" variant="secondary" onPress={() => setPublishOpen(false)} testID="timetable-publish-cancel" />
      </Sheet>
    </Screen>
  );
}
