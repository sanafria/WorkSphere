import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { inr } from '@/src/components/ListScreen';
import { Badge, Button, Card, Chips, Field, fmtDate, H, IconButton, Kpi, KpiGrid, localDate, Muted, Screen, Section, StateView } from '@/src/components/ui';
import { DateField } from '@/src/components/DateField';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';
import { colors, radius } from '@/src/theme';

export default function Budget() {
  const o = useApi<any>('/hod/budget/overview');
  const e = useApi<any[]>('/hod/budget/expenses');
  const qc = useQueryClient();
  const toast = useToast();
  const k = o.data?.kpis;
  const cats = list(o.data?.categories);
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState(localDate());
  const [saving, setSaving] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['/hod/budget/overview'] }); qc.invalidateQueries({ queryKey: ['/hod/budget/expenses'] }); };

  const add = async () => {
    if (!cat || !title.trim() || !(parseFloat(amount) > 0)) { toast('Category, title and amount are required', 'error'); return; }
    setSaving(true);
    try {
      await api('/hod/budget/expenses', { method: 'POST', body: { category: cat, title: title.trim(), amount: parseFloat(amount), vendor: vendor.trim(), expense_date: date } });
      refresh(); setOpen(false); setTitle(''); setAmount(''); setVendor('');
      toast('Expense recorded');
    } catch (err: any) { toast(err.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Screen back title="Budget" subtitle={o.data ? `${o.data.academic_year} · ${o.data.department}` : 'Department budget'} refreshing={o.isRefetching} onRefresh={() => { o.refetch(); e.refetch(); }} testID="budget-screen"
      right={<IconButton icon="add" onPress={() => { setCat(cats[0]?.category || ''); setOpen(true); }} testID="add-expense-button" />}>
      <StateView loading={o.isLoading} error={o.error} onRetry={o.refetch} />
      {k && (
        <KpiGrid>
          <Kpi label="Allocated" value={inr(k.total_allocated)} icon="wallet" tone="brand" testID="budget-allocated" />
          <Kpi label="Spent" value={inr(k.total_spent)} icon="cart" testID="budget-spent" />
          <Kpi label="Balance" value={inr(k.balance_remaining)} icon="cash" tone="good" testID="budget-balance" />
          <Kpi label={`Utilisation · ${k.pending_approvals} pending`} value={`${k.utilization_pct}%`} icon="pie-chart" tone={k.pending_approvals ? 'warn' : 'neutral'} testID="budget-utilisation" />
        </KpiGrid>
      )}
      {cats.length > 0 && <Section title="Categories" />}
      {cats.map((c, i) => (
        <Card key={c.category} index={i} testID={`budget-category-${i}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <H style={{ flex: 1, fontSize: 14 }}>{c.category}</H><Muted>{c.utilization_pct}%</Muted>
          </View>
          <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary }}>
            <View style={{ width: `${Math.min(100, c.utilization_pct)}%`, height: 6, borderRadius: radius.pill, backgroundColor: colors.brand }} />
          </View>
          <Muted>{inr(c.spent)} spent of {inr(c.allocated)} · {inr(c.balance)} left{c.pending ? ` · ${inr(c.pending)} pending` : ''}</Muted>
        </Card>
      ))}
      <Section title="Expenses" />
      <StateView loading={e.isLoading} empty={!e.isLoading && !list(e.data).length} emptyText="No expenses recorded." emptyIcon="receipt-outline" />
      {list(e.data).map((x, i) => (
        <Card key={x.id} index={i} testID={`expense-${x.id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{x.title}</H><Muted>{x.category}</Muted></View><Badge label={x.status} />
          </View>
          <Muted>{inr(x.amount)} · {fmtDate(x.expense_date)} · {x.requested_by}{x.vendor ? ` · ${x.vendor}` : ''}</Muted>
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Record expense" testID="expense-sheet">
        <Muted>Category</Muted>
        <Chips flush value={cat} onChange={setCat} testIDPrefix="expense-category" options={cats.map((c, i) => ({ key: c.category, label: c.category.length > 26 ? `${c.category.slice(0, 24)}…` : c.category, i }))} />
        <Field label="Title" value={title} onChangeText={setTitle} testID="expense-title-input" />
        <Field label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" testID="expense-amount-input" />
        <Field label="Vendor (optional)" value={vendor} onChangeText={setVendor} testID="expense-vendor-input" />
        <DateField label="Expense date" value={date} onChange={setDate} max={localDate()} testID="expense-date-input" />
        <Button title="Save expense" onPress={add} loading={saving} testID="expense-save-button" />
      </Sheet>
    </Screen>
  );
}
