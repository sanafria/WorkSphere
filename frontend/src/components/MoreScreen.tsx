import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../auth';
import { Badge, Body, Button, Card, H, IconName, Muted, Row, Screen, styles as ui } from './ui';
import { colors } from '../theme';

export type MoreItem = { icon: IconName; title: string; subtitle?: string; href: string };

export function MoreScreen({ items }: { items: MoreItem[] }) {
  const { user, logout } = useAuth();
  return (
    <Screen title="More" subtitle="Tools & account" tab testID="more-screen">
      <Card testID="profile-card">
        <H>{user?.name}</H>
        <Muted>{user?.email}</Muted>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Badge label={(user?.role || '').toUpperCase()} tone="brand" />
          <Badge label={user?.identifier || ''} tone="neutral" />
        </View>
      </Card>
      <View style={[ui.card, { padding: 0, gap: 0 }]}>
        {items.map((it, i) => (
          <View key={it.href} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.divider } : undefined}>
            <Row icon={it.icon} title={it.title} subtitle={it.subtitle} onPress={() => router.push(it.href as any)} testID={`more-item-${it.href.replace(/\//g, '')}`} />
          </View>
        ))}
      </View>
      <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={async () => { await logout(); router.replace('/login'); }} testID="logout-button" />
      <Body style={{ textAlign: 'center', color: colors.muted, fontSize: 12 }}>WorkSphere · SDMCET Information Science & Engineering</Body>
    </Screen>
  );
}

export const commonMore: MoreItem[] = [
  { icon: 'notifications-outline', title: 'Notifications', href: '/notifications' },
  { icon: 'megaphone-outline', title: 'Announcements', href: '/announcements' },
  { icon: 'briefcase-outline', title: 'Placements', subtitle: 'Department placement statistics', href: '/placements' },
];
