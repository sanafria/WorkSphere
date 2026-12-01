import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { FacultyPicker } from '@/src/components/FacultyPicker';
import { Badge, Body, Button, Card, Chips, Field, H, IconButton, Muted, Screen, StateView, styles as ui } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors, spacing } from '@/src/theme';

const PATH = '/hod/subject-allocations';
const SEMS = ['all', '1', '3', '5', '7'];

export default function SubjectAllocations() {
  const q = useApi<any[]>(PATH);
  const subs = useApi<any[]>('/hod/subjects');
  const qc = useQueryClient();
  const toast = useToast();
  const [sem, setSem] = useState('all');
  const [term, setTerm] = useState('');
  const [limit, setLimit] = useState(60);
  const [edit, setEdit] = useState<any | null>(null);
  const [del, setDel] = useState<any | null>(null);
  const [adding, setAdding] = useState(false);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [subTerm, setSubTerm] = useState('');
  const [fac, setFac] = useState('');
  const [saving, setSaving] = useState(false);

  const all = list(q.data);
  const shown = all.filter((x) => (sem === 'all' || String(x.semester) === sem) && (!term.trim() || `${x.subject_name} ${x.subject_code} ${x.faculty_name}`.toLowerCase().includes(term.trim().toLowerCase())));
  const allocatedKeys = new Set(all.map((a) => `${a.subject_id}-${a.semester}-${a.section}`));
  const unallocated = list(subs.data).filter((s) => !allocatedKeys.has(`${s.subject_id}-${s.semester}-${s.section}`)
    && (!subTerm.trim() || `${s.name} ${s.code}`.toLowerCase().includes(subTerm.trim().toLowerCase())));
  const refresh = () => { qc.invalidateQueries({ queryKey: [PATH] }); qc.invalidateQueries({ queryKey: ['/hod/faculty'] }); qc.invalidateQueries({ queryKey: ['/hod/subjects'] }); };

  const run = async (fn: () => Promise<any>, msg: string, done: () => void) => {
    setSaving(true);
    try { await fn(); refresh(); toast(msg); done(); } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const saveEdit = () => {
    if (!fac || fac === edit.faculty_id) { toast('Pick a different faculty member', 'error'); return; }
    run(() => api(`${PATH}/${edit.allocation_id}`, { method: 'PUT', body: { faculty_id: fac } }), 'Allocation updated', () => setEdit(null));
  };
  const saveNew = () => {
    const s = list(subs.data).find((x) => `${x.subject_id}-${x.section}` === subjectId);
    if (!s || !fac) { toast('Choose a subject and a faculty member', 'error'); return; }
    run(() => api(PATH, { method: 'POST', body: { subject_id: s.subject_id, faculty_id: fac, semester: s.semester, section: s.section, academic_year: s.academic_year } }),
      `${s.code} allocated`, () => { setAdding(false); setSubjectId(null); setFac(''); setSubTerm(''); });
  };

  return (
    <Screen back title="Subject allocation" subtitle={`${shown.length} of ${all.length} allocations`} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); subs.refetch(); }} testID="subject-allocations-screen"
      right={<IconButton icon="add" onPress={() => { setFac(''); setSubjectId(null); setAdding(true); }} testID="add-allocation-button" />}
      stickyBelowHeader={<View>
        <View style={{ paddingHorizontal: spacing.lg }}><Field label="Search" value={term} onChangeText={setTerm} placeholder="Subject or faculty" testID="subject-allocations-search-input" /></View>
        <Chips value={sem} onChange={setSem} testIDPrefix="subject-allocations-filter" options={SEMS.map((s) => ({ key: s, label: s === 'all' ? 'All' : `Sem ${s}` }))} />
      </View>}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !shown.length} emptyText="No allocations match." />
      {shown.slice(0, limit).map((x, i) => (
        <Card key={x.allocation_id} index={i} testID={`allocation-${x.allocation_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{x.subject_name}</H><Muted>{x.subject_code} · Sem {x.semester} {x.section} · {x.credits} cr</Muted></View>
            <Badge label={x.role} tone="brand" />
          </View>
          <Body>{x.faculty_name}{x.assistant_faculty_name ? ` + ${x.assistant_faculty_name}` : ''}</Body>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Change faculty" icon="swap-horizontal" variant="secondary" style={{ flex: 1 }} onPress={() => { setFac(x.faculty_id); setEdit(x); }} testID={`allocation-edit-${x.allocation_id}`} />
            <Button title="Remove" variant="secondary" onPress={() => setDel(x)} testID={`allocation-remove-${x.allocation_id}`} />
          </View>
        </Card>
      ))}
      {shown.length > limit && <Button title={`Show more (${shown.length - limit} left)`} variant="secondary" onPress={() => setLimit(limit + 100)} testID="subject-allocations-show-more" />}

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title="Change faculty" testID="allocation-edit-sheet">
        <Muted>{edit?.subject_code} · {edit?.subject_name} · Sem {edit?.semester} {edit?.section}</Muted>
        <FacultyPicker value={fac} onChange={setFac} testID="allocation-edit-faculty" />
        <Button title="Save" onPress={saveEdit} loading={saving} testID="allocation-edit-save" />
      </Sheet>

      <Sheet visible={!!del} onClose={() => setDel(null)} title="Remove allocation?" testID="allocation-remove-sheet">
        <Muted>{del?.faculty_name} will no longer teach {del?.subject_name} (Sem {del?.semester} {del?.section}).</Muted>
        <Button title="Remove" variant="danger" loading={saving} onPress={() => run(() => api(`${PATH}/${del.allocation_id}`, { method: 'DELETE' }), 'Allocation removed', () => setDel(null))} testID="allocation-remove-confirm" />
        <Button title="Cancel" variant="secondary" onPress={() => setDel(null)} testID="allocation-remove-cancel" />
      </Sheet>

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Allocate a subject" testID="allocation-add-sheet">
        <Field label="Subject" value={subTerm} onChangeText={setSubTerm} placeholder={`Search ${unallocated.length} unallocated subjects`} testID="allocation-subject-search" />
        <ScrollView style={[ui.card, { padding: 0, gap: 0, maxHeight: 200 }]} nestedScrollEnabled testID="allocation-subject-list">
          {unallocated.length === 0 && <Muted style={{ padding: spacing.md }}>{subTerm.trim() ? 'No subjects match your search.' : 'Every subject is already allocated.'}</Muted>}
          {unallocated.map((s) => (
            <Pressable key={`${s.subject_id}-${s.section}`} onPress={() => setSubjectId(`${s.subject_id}-${s.section}`)} testID={`allocation-subject-${s.subject_id}`}
              style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: subjectId === `${s.subject_id}-${s.section}` ? colors.brandSoft : 'transparent' }}>
              <Body numberOfLines={1} style={subjectId === `${s.subject_id}-${s.section}` ? { color: colors.brand, fontWeight: '700' } : undefined}>{s.code} · {s.name}</Body>
              <Muted>Sem {s.semester} {s.section} · {s.course_type} · {s.credits} cr</Muted>
            </Pressable>
          ))}
        </ScrollView>
        <Muted>Faculty</Muted>
        <FacultyPicker value={fac} onChange={setFac} testID="allocation-add-faculty" />
        <Button title="Allocate" onPress={saveNew} loading={saving} testID="allocation-add-save" />
      </Sheet>
    </Screen>
  );
}
