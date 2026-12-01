import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { FacultyPicker } from '@/src/components/FacultyPicker';
import { Button, Card, Chips, Field, H, Muted, Screen, StateView } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors, spacing } from '@/src/theme';

type F = 'all' | 'unassigned' | '1' | '3' | '5' | '7';

export default function MentorAllocations() {
  const q = useApi<any[]>('/hod/students');
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState<F>('all');
  const [term, setTerm] = useState('');
  const [limit, setLimit] = useState(60);
  const [sel, setSel] = useState<string[]>([]);
  const [assign, setAssign] = useState(false);
  const [fac, setFac] = useState('');
  const [del, setDel] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const all = list(q.data);
  const unassigned = all.filter((s) => !s.mentor_id).length;
  const shown = all.filter((s) => (f === 'all' || (f === 'unassigned' ? !s.mentor_id : String(s.semester) === f))
    && (!term.trim() || `${s.name} ${s.usn} ${s.mentor_name || ''}`.toLowerCase().includes(term.trim().toLowerCase())));
  const toggle = (usn: string) => setSel((x) => (x.includes(usn) ? x.filter((u) => u !== usn) : [...x, usn]));
  const refresh = () => ['/hod/students', '/hod/mentor-allocations', '/hod/faculty'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const save = async () => {
    if (!fac) { toast('Choose a mentor', 'error'); return; }
    setSaving(true);
    try {
      await api('/hod/mentor-allocations', { method: 'POST', body: { faculty_id: fac, usns: sel } });
      refresh(); toast(`Mentor assigned to ${sel.length} student(s)`); setSel([]); setAssign(false); setFac('');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const remove = async () => {
    setSaving(true);
    try { await api(`/hod/mentor-allocations/${del.usn}`, { method: 'DELETE' }); refresh(); toast('Mentor removed'); setDel(null); }
    catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen back title="Mentor allocation" subtitle={`${all.length - unassigned} mapped · ${unassigned} unassigned`} refreshing={q.isRefetching} onRefresh={q.refetch} testID="mentor-allocations-screen"
      stickyBelowHeader={<View>
        <View style={{ paddingHorizontal: spacing.lg }}><Field label="Search" value={term} onChangeText={setTerm} placeholder="Student, USN or mentor" testID="mentor-allocations-search-input" /></View>
        <Chips value={f} onChange={setF} testIDPrefix="mentor-allocations-filter" options={[{ key: 'all', label: 'All' }, { key: 'unassigned', label: `Unassigned (${unassigned})` }, ...(['1', '3', '5', '7'] as F[]).map((s) => ({ key: s, label: `Sem ${s}` }))]} />
      </View>}
      footer={sel.length > 0 ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button title="Clear" variant="secondary" onPress={() => setSel([])} testID="mentor-selection-clear" />
          <Button title={`Assign mentor (${sel.length})`} icon="person-add-outline" style={{ flex: 1 }} onPress={() => setAssign(true)} testID="mentor-assign-button" />
        </View>
      ) : undefined}>
      <Muted>Tap students to select them, then assign a mentor.</Muted>
      {shown.length > 0 && <Button title={`Select all ${Math.min(shown.length, limit)} shown`} variant="secondary" icon="checkmark-done" onPress={() => setSel(Array.from(new Set([...sel, ...shown.slice(0, limit).map((s) => s.usn)])))} testID="mentor-select-all" />}
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !shown.length} emptyText="No students match." />
      {shown.slice(0, limit).map((s, i) => {
        const on = sel.includes(s.usn);
        return (
          <Pressable key={s.usn} onPress={() => toggle(s.usn)} testID={`mentor-student-${s.usn}`}>
            <Card index={i} style={on ? { borderColor: colors.brand, borderWidth: 2 } : undefined}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? colors.brand : colors.muted} />
                <View style={{ flex: 1 }}>
                  <H style={{ fontSize: 15 }}>{s.name}</H>
                  <Muted>{s.usn} · Sem {s.semester} {s.section}</Muted>
                  <Muted style={!s.mentor_id ? { color: colors.warning, fontWeight: '700' } : undefined}>{s.mentor_name ? `Mentor: ${s.mentor_name}` : 'No mentor assigned'}</Muted>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button title="Profile" variant="secondary" style={{ flex: 1 }} onPress={() => router.push(`/student-detail/${s.usn}`)} testID={`mentor-student-profile-${s.usn}`} />
                {!!s.mentor_id && <Button title="Remove mentor" variant="secondary" style={{ flex: 1 }} onPress={() => setDel(s)} testID={`mentor-remove-${s.usn}`} />}
              </View>
            </Card>
          </Pressable>
        );
      })}
      {shown.length > limit && <Button title={`Show more (${shown.length - limit} left)`} variant="secondary" onPress={() => setLimit(limit + 100)} testID="mentor-allocations-show-more" />}

      <Sheet visible={assign} onClose={() => setAssign(false)} title={`Assign mentor to ${sel.length} student(s)`} testID="mentor-assign-sheet">
        <FacultyPicker showMentees value={fac} onChange={setFac} testID="mentor-assign-faculty" />
        <Button title="Assign" onPress={save} loading={saving} testID="mentor-assign-save" />
      </Sheet>
      <Sheet visible={!!del} onClose={() => setDel(null)} title="Remove mentor?" testID="mentor-remove-sheet">
        <Muted>{del?.name} ({del?.usn}) will no longer be mentored by {del?.mentor_name}.</Muted>
        <Button title="Remove" variant="danger" onPress={remove} loading={saving} testID="mentor-remove-confirm" />
        <Button title="Cancel" variant="secondary" onPress={() => setDel(null)} testID="mentor-remove-cancel" />
      </Sheet>
    </Screen>
  );
}
