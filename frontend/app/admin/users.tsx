import React, { useMemo, useState } from 'react';
import { Switch, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { useAuth } from '@/src/auth';
import { list } from '@/src/hooks';
import { Badge, Button, Card, Chips, Field, H, Muted, Screen, StateView } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors, spacing } from '@/src/theme';

type R = 'all' | 'student' | 'faculty' | 'hod' | 'admin';

export default function Users() {
  const { user } = useAuth();
  const q = useApi<any[]>('/admin/users');
  const qc = useQueryClient();
  const toast = useToast();
  const [role, setRole] = useState<R>('all');
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [limit, setLimit] = useState(60);
  const all = list(q.data);
  const items = useMemo(() => all.filter((u) => (role === 'all' || u.role === role) && (!search.trim() || `${u.name} ${u.identifier} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()))), [all, role, search]);

  const toggle = async () => {
    if (!confirm) return;
    setSaving(true);
    try {
      await api(`/admin/users/${confirm.user_id}/status`, { method: 'PATCH', body: { is_active: !confirm.is_active } });
      qc.invalidateQueries({ queryKey: ['/admin/users'] });
      toast(`${confirm.name} ${confirm.is_active ? 'deactivated' : 'activated'}`);
      setConfirm(null);
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen title="Users" subtitle={`${items.length} of ${all.length} accounts`} tab refreshing={q.isRefetching} onRefresh={q.refetch} testID="admin-users-screen"
      stickyBelowHeader={
        <View>
          <View style={{ paddingHorizontal: spacing.lg }}><Field label="Search" value={search} onChangeText={setSearch} placeholder="Name, ID or email" testID="admin-user-search-input" autoCapitalize="none" /></View>
          <Chips value={role} onChange={setRole} testIDPrefix="admin-role-filter" options={[{ key: 'all', label: 'All' }, { key: 'student', label: 'Students' }, { key: 'faculty', label: 'Faculty' }, { key: 'hod', label: 'HOD' }, { key: 'admin', label: 'Admin' }]} />
        </View>
      }>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No users match." emptyIcon="search-outline" />
      {items.slice(0, limit).map((u, i) => (
        <Card key={u.user_id} index={i} testID={`admin-user-${u.user_id}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <H style={{ fontSize: 15 }}>{u.name}</H>
              <Muted>{u.identifier} · {u.email}</Muted>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                <Badge label={u.role.toUpperCase()} tone="brand" />
                <Badge label={u.is_active ? 'Active' : 'Inactive'} />
              </View>
            </View>
            {u.user_id !== user?.user_id && (
              <Switch value={!!u.is_active} onValueChange={() => setConfirm(u)} trackColor={{ true: colors.success, false: colors.border }} thumbColor={colors.surfaceSecondary} testID={`admin-user-toggle-${u.user_id}`} />
            )}
          </View>
        </Card>
      ))}
      {items.length > limit && <Button title={`Show more (${items.length - limit} left)`} variant="secondary" onPress={() => setLimit(limit + 100)} testID="admin-users-show-more" />}
      <Sheet visible={!!confirm} onClose={() => setConfirm(null)} title={confirm?.is_active ? 'Deactivate account?' : 'Activate account?'} testID="user-status-sheet">
        <Muted>{confirm?.name} ({confirm?.identifier}) will {confirm?.is_active ? 'no longer be able to sign in' : 'be able to sign in again'}.</Muted>
        <Button title={confirm?.is_active ? 'Deactivate' : 'Activate'} variant={confirm?.is_active ? 'danger' : 'primary'} onPress={toggle} loading={saving} testID="user-status-confirm-button" />
        <Button title="Cancel" variant="secondary" onPress={() => setConfirm(null)} testID="user-status-cancel-button" />
      </Sheet>
    </Screen>
  );
}
