import React from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { colors, fonts, radius, spacing, type } from '../theme';
import { usesNativeTabs } from '../navigation';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

type ScreenProps = {
  title: string;
  subtitle?: string;
  back?: boolean;
  tab?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode;
  stickyBelowHeader?: React.ReactNode;
  testID?: string;
};

export function Screen({ title, subtitle, back, tab, right, children, refreshing, onRefresh, footer, stickyBelowHeader, testID }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottom = tab ? (usesNativeTabs ? insets.bottom : 0) + spacing.xl : footer ? spacing.lg : insets.bottom + spacing.xl;
  return (
    <View style={styles.root} testID={testID}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.headerRow}>
          {back && (
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={styles.iconBtn} testID="header-back-button" hitSlop={8}>
              <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, back && { fontSize: type.xl }]} numberOfLines={1}>{title}</Text>
            {!!subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
          </View>
          {right}
        </View>
        {stickyBelowHeader}
      </View>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: bottom, gap: spacing.lg }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>{footer}</View>}
    </View>
  );
}

export function IconButton({ icon, onPress, testID, badge }: { icon: IconName; onPress: () => void; testID: string; badge?: number }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.iconBtn, styles.iconBtnBg, pressed && { opacity: 0.6 }]} testID={testID} hitSlop={6}>
      <Ionicons name={icon} size={20} color={colors.onSurface} />
      {!!badge && <View style={styles.dot}><Text style={styles.dotText}>{badge > 9 ? '9+' : badge}</Text></View>}
    </Pressable>
  );
}

export function Card({ children, style, onPress, testID, index = 0 }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void; testID?: string; index?: number }) {
  const body = <View style={[styles.card, style]}>{children}</View>;
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}>
      {onPress ? (
        <Pressable onPress={onPress} testID={testID} style={({ pressed }) => pressed && { opacity: 0.75, transform: [{ scale: 0.99 }] }}>{body}</Pressable>
      ) : <View testID={testID}>{body}</View>}
    </Animated.View>
  );
}

export const Section = ({ title, action }: { title: string; action?: React.ReactNode }) => (
  <View style={styles.sectionRow}>
    <Text style={styles.section}>{title}</Text>
    {action}
  </View>
);

export function Kpi({ label, value, icon, tone = 'neutral', testID }: { label: string; value: string | number; icon: IconName; tone?: Tone; testID: string }) {
  const t = toneColors(tone);
  return (
    <View style={styles.kpi} testID={testID}>
      <View style={[styles.kpiIcon, { backgroundColor: t.bg }]}><Ionicons name={icon} size={18} color={t.fg} /></View>
      <Text style={styles.kpiValue} numberOfLines={1}>{value}</Text>
      <Text style={styles.kpiLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

export const KpiGrid = ({ children }: { children: React.ReactNode }) => <View style={styles.grid}>{children}</View>;

export type Tone = 'good' | 'warn' | 'bad' | 'brand' | 'neutral';
const toneColors = (tone: Tone) => ({
  good: { bg: colors.brandTertiary, fg: colors.successText },
  warn: { bg: colors.warningSoft, fg: colors.warning },
  bad: { bg: colors.errorSoft, fg: colors.error },
  brand: { bg: colors.brandSoft, fg: colors.brand },
  neutral: { bg: colors.surfaceTertiary, fg: colors.onSurface },
}[tone]);

export const statusTone = (s?: string | null): Tone => {
  const v = (s || '').toLowerCase();
  if (/(detain|reject|overdue|shortage|inactive|risk|below)/.test(v)) return 'bad';
  if (/(pending|progress|warning|review|not started)/.test(v)) return 'warn';
  if (/(eligible|approved|complete|active|present|safe|good|within|above|placed)/.test(v)) return 'good';
  return 'neutral';
};

export function Badge({ label, tone, testID }: { label: string; tone?: Tone; testID?: string }) {
  const t = toneColors(tone || statusTone(label));
  return <View style={[styles.badge, { backgroundColor: t.bg }]} testID={testID}><Text style={[styles.badgeText, { color: t.fg }]} numberOfLines={1}>{label}</Text></View>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, testID, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; loading?: boolean; disabled?: boolean; icon?: IconName; testID: string; style?: ViewStyle;
}) {
  const bg = variant === 'primary' ? colors.brandPrimary : variant === 'danger' ? colors.error : colors.surfaceSecondary;
  const fg = variant === 'secondary' ? colors.onSurface : colors.onBrandPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      testID={testID}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, variant === 'secondary' && styles.btnOutline, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]} />
    </View>
  );
}

export function Row({ icon, title, subtitle, right, onPress, testID }: { icon?: IconName; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} testID={testID} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceTertiary }]}>
      {icon && <View style={styles.rowIcon}><Ionicons name={icon} size={18} color={colors.brand} /></View>}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={2}>{title}</Text>
        {!!subtitle && <Text style={styles.rowSub} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null)}
    </Pressable>
  );
}

export function StateView({ loading, error, empty, onRetry, emptyText = 'Nothing here yet.', emptyIcon = 'file-tray-outline', testID = 'state-view' }: {
  loading?: boolean; error?: unknown; empty?: boolean; onRetry?: () => void; emptyText?: string; emptyIcon?: IconName; testID?: string;
}) {
  if (loading) {
    return (
      <View style={styles.state} testID={`${testID}-loading`}>
        <ActivityIndicator color={colors.brand} />
        <Text style={styles.stateText}>Loading from WorkSphere…</Text>
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.state} testID={`${testID}-error`}>
        <Ionicons name="cloud-offline-outline" size={32} color={colors.error} />
        <Text style={styles.stateText}>{(error as Error).message || 'Something went wrong'}</Text>
        {onRetry && <Button title="Retry" variant="secondary" onPress={onRetry} testID={`${testID}-retry-button`} />}
      </View>
    );
  }
  if (empty) {
    return (
      <View style={styles.state} testID={`${testID}-empty`}>
        <Ionicons name={emptyIcon} size={32} color={colors.muted} />
        <Text style={styles.stateText}>{emptyText}</Text>
      </View>
    );
  }
  return null;
}

export function Chips<T extends string>({ options, value, onChange, testIDPrefix, flush }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; testIDPrefix: string; flush?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 56, flexGrow: 0 }} contentContainerStyle={[styles.chips, flush && { paddingHorizontal: 0 }]}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} testID={`${testIDPrefix}-${o.key}`} hitSlop={{ top: 4, bottom: 4 }}
            style={[styles.chip, active && { backgroundColor: colors.surfaceInverse, borderColor: colors.surfaceInverse }]}>
            <Text style={[styles.chipText, active && { color: colors.onSurfaceInverse }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export const Muted = ({ children, style, onPress, testID }: { children: React.ReactNode; style?: any; onPress?: () => void; testID?: string }) => (
  <Text style={[styles.muted, onPress && { color: colors.brand, fontWeight: '700' }, style]} onPress={onPress} testID={testID} suppressHighlighting={false}>{children}</Text>
);
export const Body = ({ children, style, numberOfLines }: { children: React.ReactNode; style?: any; numberOfLines?: number }) => <Text style={[styles.body, style]} numberOfLines={numberOfLines}>{children}</Text>;
export const H = ({ children, style }: { children: React.ReactNode; style?: any }) => <Text style={[styles.h, style]}>{children}</Text>;

export const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};
export const pct = (v: any) => `${Math.round(Number(v) || 0)}%`;
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.onSurface },
  subtitle: { fontFamily: fonts.text, fontSize: type.sm, color: colors.muted, marginTop: 2 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  iconBtnBg: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  dot: { position: 'absolute', top: 4, right: 4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  dotText: { color: colors.onBrand, fontSize: 9, fontWeight: '700' },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.sm, overflow: 'hidden' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  section: { fontFamily: fonts.display, fontSize: type.xl, color: colors.onSurface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  kpi: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.xs },
  kpiIcon: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  kpiValue: { fontFamily: fonts.display, fontSize: type.xxl, color: colors.onSurface },
  kpiLabel: { fontFamily: fonts.text, fontSize: type.sm, color: colors.muted },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start', maxWidth: 160 },
  badgeText: { fontFamily: fonts.text, fontSize: 11, fontWeight: '700' },
  btn: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  btnOutline: { borderWidth: 1, borderColor: colors.borderStrong },
  btnText: { fontFamily: fonts.text, fontSize: type.base, fontWeight: '700' },
  label: { fontFamily: fonts.text, fontSize: type.sm, color: colors.muted, fontWeight: '600' },
  input: { minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontFamily: fonts.text, fontSize: type.lg, color: colors.onSurface },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  rowIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: fonts.text, fontSize: type.base, fontWeight: '600', color: colors.onSurface },
  rowSub: { fontFamily: fonts.text, fontSize: type.sm, color: colors.muted, marginTop: 2 },
  state: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  stateText: { fontFamily: fonts.text, fontSize: type.base, color: colors.muted, textAlign: 'center', paddingHorizontal: spacing.xl },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, alignItems: 'center' },
  chip: { height: 36, flexShrink: 0, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, justifyContent: 'center' },
  chipText: { fontFamily: fonts.text, fontSize: type.sm, fontWeight: '600', color: colors.onSurface },
  muted: { fontFamily: fonts.text, fontSize: type.sm, color: colors.muted },
  body: { fontFamily: fonts.text, fontSize: type.base, color: colors.onSurface, lineHeight: 20 },
  h: { fontFamily: fonts.text, fontSize: type.lg, fontWeight: '700', color: colors.onSurface },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.surfaceSecondary, borderTopWidth: 1, borderTopColor: colors.border },
});
