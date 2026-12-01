import React from 'react';
import { Platform } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useAuth, Role } from '../auth';
import { usesNativeTabs } from '../navigation';
import { colors, fonts } from '../theme';
import type { IconName } from './ui';

export type TabDef = { name: string; title: string; icon: IconName; sf: string };

export function RoleTabs({ role, tabs }: { role: Role; tabs: TabDef[] }) {
  const { user, ready } = useAuth();
  if (ready && (!user || user.role !== role)) return <Redirect href="/" />;

  if (usesNativeTabs) {
    return (
      <NativeTabs tintColor={colors.brand}>
        {tabs.map((t) => (
          <NativeTabs.Trigger key={t.name} name={t.name}>
            <NativeTabs.Trigger.Icon sf={t.sf as any} />
            <NativeTabs.Trigger.Label>{t.title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, ...(Platform.OS === 'web' ? { height: 64 } : {}) },
        tabBarItemStyle: { alignSelf: 'center' },
        tabBarLabelStyle: { fontFamily: fonts.text, fontSize: 11, fontWeight: '600' },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarButtonTestID: `tab-${role}-${t.name}`,
            tabBarIcon: ({ color, focused }) => <Ionicons name={(focused ? t.icon : `${t.icon}-outline`) as IconName} size={22} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
