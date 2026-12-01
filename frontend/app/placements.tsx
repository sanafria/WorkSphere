import React from 'react';
import { View } from 'react-native';
import { useApi } from '@/src/api';
import { Card, fmtDate, H, Kpi, KpiGrid, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { colors, radius } from '@/src/theme';

export default function Placements() {
  const q = useApi<any>('/placements');
  const d = q.data; const h = d?.highlights;
  const overview: any[] = d?.overview || [];
  const maxOffers = Math.max(1, ...overview.map((o) => Number(o.offers_count || 0)));
  return (
    <Screen title="Placements" subtitle={d ? `Latest year ${d.latestYear}` : 'Training & placement cell'} back refreshing={q.isRefetching} onRefresh={q.refetch} testID="placements-screen">
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} />
      {h && (
        <>
          <KpiGrid>
            <Kpi label="Companies visited" value={h.totalCompanies} icon="business" testID="placement-companies" />
            <Kpi label="Total offers" value={h.totalOffers} icon="ribbon" tone="brand" testID="placement-offers" />
            <Kpi label="Avg package (LPA)" value={h.avgPackageLpa} icon="cash" tone="good" testID="placement-avg" />
            <Kpi label="Highest (LPA)" value={h.highestPackageLpa} icon="trending-up" tone="good" testID="placement-highest" />
          </KpiGrid>
          <Card testID="ise-placement-card">
            <Muted>INFORMATION SCIENCE & ENGINEERING</Muted>
            <H>{h.isePlaced} placed · {h.iseOffers} offers</H>
            <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
              <View style={{ width: `${Math.min(100, h.isePlacementRate)}%`, height: 8, borderRadius: radius.pill, backgroundColor: colors.brand }} />
            </View>
            <Muted>{h.isePlacementRate}% placement rate</Muted>
          </Card>
          {overview.length > 0 && <Section title="Year-wise overview" />}
          {overview.map((o, i) => {
            const offers = Number(o.offers_count || 0);
            return (
              <Card key={o.year || i} index={i} testID={`placement-year-${i}`}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <H style={{ fontSize: 15 }}>{o.year}</H><Muted>{offers} offers</Muted>
                </View>
                <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
                  <View style={{ width: `${(offers / maxOffers) * 100}%`, height: 6, borderRadius: radius.pill, backgroundColor: colors.success }} />
                </View>
                <Muted>{o.companies_visited} companies · {o.students_placed} placed · avg {o.avg_package} LPA · highest {o.highest_package} LPA</Muted>
              </Card>
            );
          })}
          {d.incharge && (
            <Card testID="placement-incharge-card">
              <Muted>PLACEMENT INCHARGE</Muted>
              <H>{d.incharge.name}</H>
              <Muted>{d.incharge.designation}</Muted>
              <Muted>{d.incharge.email}</Muted>
            </Card>
          )}
          <Muted>Last updated {fmtDate(d.lastUpdated)}</Muted>
        </>
      )}
    </Screen>
  );
}
