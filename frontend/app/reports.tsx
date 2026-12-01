import React, { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { downloadAndShare } from '@/src/utils/download';
import { Button, Card, Chips, H, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { useToast } from '@/src/components/Toast';
import { colors } from '@/src/theme';

const TYPES = [
  { key: 'ATTENDANCE_SHORTAGE', label: 'Attendance shortage' },
  { key: 'CIE_SUMMARY', label: 'CIE summary' },
  { key: 'FULL_DETENTION_REGISTER', label: 'Eligibility register' },
  { key: 'MENTOR_DIRECTORY', label: 'Mentor directory' },
];
const SEMS = ['all', '1', '2', '3', '4', '5', '6', '7', '8'];

export default function Reports() {
  const toast = useToast();
  const [type, setType] = useState(TYPES[0].key);
  const [sem, setSem] = useState('all');
  const [busy, setBusy] = useState(false);
  const qs = `reportType=${type}${sem !== 'all' ? `&semester=${sem}` : ''}`;
  const q = useApi<any>(`/reports/data?${qs}`);
  const rows = list(q.data?.rows);
  const cols = rows[0] ? Object.keys(rows[0]).slice(0, 6) : [];

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadAndShare(`/reports/pdf?${qs}`, `${type.toLowerCase()}${sem !== 'all' ? `_sem${sem}` : ''}_report.pdf`);
    } catch (e: any) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <Screen back title="Reports" subtitle="Preview & export official PDFs" refreshing={q.isRefetching} onRefresh={q.refetch} testID="reports-screen"
      stickyBelowHeader={<>
        <Chips value={type} onChange={setType} testIDPrefix="report-type" options={TYPES} />
        <Chips value={sem} onChange={setSem} testIDPrefix="report-sem" options={SEMS.map((s) => ({ key: s, label: s === 'all' ? 'All semesters' : `Sem ${s}` }))} />
      </>}
      footer={<Button title="Download & share PDF" icon="document-text-outline" onPress={exportPdf} loading={busy} disabled={!rows.length} testID="report-export-pdf-button" />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !rows.length} emptyText="No rows for this report and semester." emptyIcon="document-outline" />
      {rows.length > 0 && (
        <>
          <Section title={q.data?.title || 'Preview'} />
          <Muted testID="report-row-count">{rows.length} row(s) · showing first {Math.min(rows.length, 30)}</Muted>
          {rows.slice(0, 30).map((r, i) => (
            <Card key={i} index={i} testID={`report-row-${i}`}>
              <H style={{ fontSize: 14 }}>{r.student_name || r.name || r.faculty_name || r.mentor_name || r.usn}</H>
              <View style={{ gap: 2 }}>
                {cols.filter((c) => !['student_name', 'name'].includes(c)).map((c) => (
                  <Muted key={c}>{c.replace(/_/g, ' ')}: <Muted style={{ color: colors.onSurface }}>{String(r[c] ?? '—')}</Muted></Muted>
                ))}
              </View>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
