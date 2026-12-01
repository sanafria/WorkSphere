import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApi } from '../api';
import { list } from '../hooks';
import { colors, fonts, radius, spacing } from '../theme';

/** Scrollable single-select list of department faculty (from /hod/faculty). */
export function FacultyPicker({ value, onChange, testID, showMentees }: { value: string; onChange: (id: string) => void; testID: string; showMentees?: boolean }) {
  const q = useApi<any[]>('/hod/faculty');
  return (
    <ScrollView style={styles.box} nestedScrollEnabled testID={testID}>
      {list(q.data).filter((f) => f.status !== 'Inactive').map((f, i) => {
        const on = value === f.faculty_id;
        return (
          <Pressable key={f.faculty_id} onPress={() => onChange(f.faculty_id)} testID={`${testID}-${f.faculty_id}`}
            style={[styles.row, i > 0 && styles.sep, on && { backgroundColor: colors.brandSoft }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, on && { color: colors.brand }]} numberOfLines={1}>{f.name}</Text>
              <Text style={styles.sub}>{f.designation} · {showMentees ? `${f.mentees_count ?? 0} mentees` : `${f.allocated_subjects_count ?? 0} subjects`}</Text>
            </View>
            {on && <Text style={styles.tick}>Selected</Text>}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  box: { maxHeight: 240, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, minHeight: 52, paddingVertical: spacing.sm },
  sep: { borderTopWidth: 1, borderTopColor: colors.divider },
  name: { fontFamily: fonts.text, fontSize: 14, fontWeight: '600', color: colors.onSurface },
  sub: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  tick: { fontFamily: fonts.text, fontSize: 12, fontWeight: '700', color: colors.brand },
});
