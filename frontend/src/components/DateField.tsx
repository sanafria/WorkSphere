import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { colors, fonts, radius, spacing } from '../theme';

const pad = (n: number) => String(n).padStart(2, '0');
export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s?: string) => {
  const m = s && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

type Props = { label: string; value: string; onChange: (v: string) => void; testID: string; min?: string; max?: string; placeholder?: string };

/** Tap-to-pick calendar that expands inline (safe inside bottom sheets). Value is YYYY-MM-DD. */
export function DateField({ label, value, onChange, testID, min, max, placeholder = 'Select date' }: Props) {
  const [open, setOpen] = useState(false);
  const sel = parse(value);
  const [view, setView] = useState(() => { const d = sel || new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const minD = parse(min); const maxD = parse(max);
  const today = toYmd(new Date());

  const first = (view.getDay() + 6) % 7; // Monday-first offset
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => { if (!open) { const d = sel || minD || new Date(); setView(new Date(d.getFullYear(), d.getMonth(), 1)); } setOpen(!open); }} style={[styles.field, open && { borderColor: colors.brand }]} testID={testID}>
        <Ionicons name="calendar-outline" size={18} color={colors.brand} />
        <Text style={[styles.value, !sel && { color: colors.muted }]} numberOfLines={1}>
          {sel ? sel.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
      </Pressable>
      {open && (
        <View style={styles.cal} testID={`${testID}-calendar`}>
          <View style={styles.head}>
            <Pressable onPress={() => shift(-1)} style={styles.nav} testID={`${testID}-prev-month`} hitSlop={6}><Ionicons name="chevron-back" size={20} color={colors.onSurface} /></Pressable>
            <Text style={styles.month}>{view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
            <Pressable onPress={() => shift(1)} style={styles.nav} testID={`${testID}-next-month`} hitSlop={6}><Ionicons name="chevron-forward" size={20} color={colors.onSurface} /></Pressable>
          </View>
          <View style={styles.grid}>
            {WEEK.map((w) => <Text key={w} style={styles.wk}>{w}</Text>)}
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={styles.cell} />;
              const date = new Date(view.getFullYear(), view.getMonth(), d);
              const ymd = toYmd(date);
              const disabled = (minD && date < minD) || (maxD && date > maxD);
              const on = ymd === value;
              return (
                <Pressable key={ymd} disabled={!!disabled} onPress={() => { onChange(ymd); setOpen(false); }} style={styles.cell} testID={`${testID}-day-${ymd}`}>
                  <View style={[styles.day, on && { backgroundColor: colors.brand }, !on && ymd === today && { borderWidth: 1, borderColor: colors.brand }]}>
                    <Text style={[styles.dayText, on && { color: colors.onBrand, fontWeight: '700' }, disabled && { color: colors.border }]}>{d}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => { const t = new Date(); if ((!minD || t >= minD) && (!maxD || t <= maxD)) { onChange(today); setOpen(false); } else setView(new Date(t.getFullYear(), t.getMonth(), 1)); }} style={styles.todayBtn} testID={`${testID}-today`}>
            <Text style={styles.todayText}>Today</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, fontWeight: '600' },
  field: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, paddingHorizontal: spacing.md },
  value: { flex: 1, fontFamily: fonts.text, fontSize: 15, color: colors.onSurface },
  cal: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, padding: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: fonts.display, fontSize: 17, color: colors.onSurface },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  wk: { width: `${100 / 7}%`, textAlign: 'center', fontFamily: fonts.text, fontSize: 11, color: colors.muted, paddingVertical: 4 },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontFamily: fonts.text, fontSize: 14, color: colors.onSurface },
  todayBtn: { alignSelf: 'flex-end', paddingHorizontal: spacing.md, minHeight: 44, justifyContent: 'center' },
  todayText: { fontFamily: fonts.text, fontWeight: '700', color: colors.brand, fontSize: 13 },
});
