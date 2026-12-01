import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useApi } from '../api';
import { list } from '../hooks';
import { Badge, Body, Button, Card, Chips, Field, H, IconName, Muted, Screen, StateView } from './ui';
import { spacing } from '../theme';

export type ListItem = { title: string; subtitle?: string; badge?: string; meta?: string; body?: string; onPress?: () => void };
export type Filter = { key: string; label: string; test: (x: any) => boolean };

type Props = {
  title: string;
  subtitle?: (items: any[], shown: any[]) => string;
  path: string;
  select?: (json: any) => any[];
  search?: (x: any) => string;
  filters?: Filter[];
  map: (x: any) => ListItem;
  keyOf: (x: any, i: number) => string | number;
  emptyText: string;
  emptyIcon?: IconName;
  testID: string;
  header?: React.ReactNode;
  right?: React.ReactNode;
  top?: React.ReactNode;
  titleFrom?: (json: any) => string | undefined;
};

export function ListScreen({ title, subtitle, path, select, search, filters, map, keyOf, emptyText, emptyIcon, testID, header, right, top, titleFrom }: Props) {
  const q = useApi<any[]>(path, select);
  const named = useApi<string | undefined>(titleFrom ? path : null, titleFrom);
  const [term, setTerm] = useState('');
  const [f, setF] = useState(filters?.[0]?.key || 'all');
  const [limit, setLimit] = useState(60);
  const all = list(q.data);
  const shown = useMemo(() => {
    const flt = filters?.find((x) => x.key === f);
    const t = term.trim().toLowerCase();
    return all.filter((x) => (!flt || flt.test(x)) && (!t || !search || search(x).toLowerCase().includes(t)));
  }, [all, f, term, filters, search]);

  const sticky = (search || filters || top) ? (
    <View>
      {top}
      {search && <View style={{ paddingHorizontal: spacing.lg }}><Field label="Search" value={term} onChangeText={setTerm} placeholder="Type to filter" autoCapitalize="none" testID={`${testID}-search-input`} /></View>}
      {filters && <Chips value={f} onChange={setF} testIDPrefix={`${testID}-filter`} options={filters.map((x) => ({ key: x.key, label: x.label }))} />}
    </View>
  ) : undefined;

  return (
    <Screen back title={named.data || title} subtitle={subtitle ? subtitle(all, shown) : `${shown.length} records`} refreshing={q.isRefetching} onRefresh={q.refetch} testID={testID} stickyBelowHeader={sticky} right={right}>
      {header}
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !shown.length} emptyText={all.length ? 'No records match this search or filter.' : emptyText} emptyIcon={emptyIcon} />
      {shown.slice(0, limit).map((x, i) => {
        const it = map(x);
        return (
          <Card key={keyOf(x, i)} index={i} onPress={it.onPress} testID={`${testID}-item-${keyOf(x, i)}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <H style={{ fontSize: 15 }}>{it.title}</H>
                {!!it.subtitle && <Muted>{it.subtitle}</Muted>}
              </View>
              {!!it.badge && <Badge label={it.badge} />}
            </View>
            {!!it.body && <Body numberOfLines={4}>{it.body}</Body>}
            {!!it.meta && <Muted>{it.meta}</Muted>}
          </Card>
        );
      })}
      {shown.length > limit && <Button title={`Show more (${shown.length - limit} left)`} variant="secondary" onPress={() => setLimit(limit + 100)} testID={`${testID}-show-more`} />}
    </Screen>
  );
}

export const inr = (n: any) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
