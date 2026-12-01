import React, { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { Badge, Body, Card, Chips, fmtDate, H, Muted, Screen, StateView } from '@/src/components/ui';

type T = 'bos' | 'boe' | 'pbsa';
const PATHS: Record<T, string> = { bos: '/governance/bos/meetings', boe: '/governance/boe/scrutinies', pbsa: '/governance/pbsa/appraisals' };
const arr = (v: any): string[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : x.title || x.name || JSON.stringify(x))) : []);

export default function Governance() {
  const [t, setT] = useState<T>('bos');
  const q = useApi<any[]>(PATHS[t]);
  const [open, setOpen] = useState<string | null>(null);
  const items = list(q.data);
  return (
    <Screen back title="Governance" subtitle="BOS meetings · BOE scrutiny · PBSA appraisals" refreshing={q.isRefetching} onRefresh={q.refetch} testID="governance-screen"
      stickyBelowHeader={<Chips value={t} onChange={(v) => { setT(v); setOpen(null); }} testIDPrefix="governance-tab" options={[{ key: 'bos', label: 'BOS meetings' }, { key: 'boe', label: 'BOE scrutiny' }, { key: 'pbsa', label: 'PBSA appraisals' }]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText="No records yet." emptyIcon="library-outline" />
      {items.map((x, i) => {
        const key = `${t}-${x.id}`;
        const ex = open === key;
        const toggle = () => setOpen(ex ? null : key);
        if (t === 'bos') return (
          <Card key={key} index={i} onPress={toggle} testID={`bos-${x.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <H style={{ flex: 1, fontSize: 15 }}>BOS Meeting #{x.meeting_no} · {x.academic_year}</H><Badge label={x.status} />
            </View>
            <Muted>{fmtDate(x.date)} · {x.time} · {x.venue}</Muted>
            <Muted>Chair {x.chairperson} · Convener {x.convener}</Muted>
            {ex && <><Muted>AGENDA</Muted>{arr(x.agenda).map((a, j) => <Body key={j}>• {a}</Body>)}<Muted>RESOLUTIONS</Muted>{arr(x.resolutions).map((a, j) => <Body key={j}>• {a}</Body>)}</>}
            <Muted>{ex ? 'Tap to collapse' : 'Tap for agenda & resolutions'}</Muted>
          </Card>
        );
        if (t === 'boe') return (
          <Card key={key} index={i} onPress={toggle} testID={`boe-${x.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{x.subject_name}</H><Muted>{x.subject_code} · Sem {x.semester} · {x.exam_cycle}</Muted></View><Badge label={x.verdict} />
            </View>
            <Muted>Scrutiny {fmtDate(x.scrutiny_date)} · Syllabus coverage {x.syllabus_coverage_pct}%</Muted>
            {ex && <>
              <Body>QP setter: {x.qp_setter}</Body><Body>Scrutinizer: {x.scrutinizer}</Body>
              {x.blooms_distribution && <Muted>Bloom&apos;s: L1–L2 {x.blooms_distribution.l1_l2_recall_understand}% · L3–L4 {x.blooms_distribution.l3_l4_apply_analyze}% · L5–L6 {x.blooms_distribution.l5_l6_evaluate_create}%</Muted>}
              {!!x.scrutinizer_remarks && <Body>{x.scrutinizer_remarks}</Body>}
            </>}
          </Card>
        );
        return (
          <Card key={key} index={i} onPress={toggle} testID={`pbsa-${x.id}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{x.faculty_name}</H><Muted>{x.designation} · {x.academic_year}</Muted></View><Badge label={x.performance_grade || x.status} />
            </View>
            <Muted>Self score {x.total_self_score} · HOD score {x.total_hod_score ?? '—'} · {x.status}</Muted>
            {ex && <>
              {!!x.hod_evaluation && <Body>{x.hod_evaluation}</Body>}
              {arr(x.hod_recommendations).map((a, j) => <Body key={j}>• {a}</Body>)}
              {list(x.research_papers).length > 0 && <Muted>{list(x.research_papers).length} research paper(s) · submitted {fmtDate(x.submission_date)}</Muted>}
            </>}
          </Card>
        );
      })}
    </Screen>
  );
}
