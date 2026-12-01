import { ListScreen } from '@/src/components/ListScreen';
import { fmtDate } from '@/src/components/ui';

const fmtValue = (v: any): string => {
  let o = v;
  if (typeof v === 'string') { try { o = JSON.parse(v); } catch { return v.slice(0, 200); } }
  if (o && typeof o === 'object') {
    return Object.entries(o).slice(0, 6).map(([k, val]) => `${k.replace(/_/g, ' ')}: ${typeof val === 'object' ? (Array.isArray(val) ? `${val.length} item(s)` : '…') : String(val)}`).join('\n');
  }
  return String(o);
};

export default function Audit() {
  return (
    <ListScreen
      title="Audit trail" testID="audit-screen" path="/audit"
      subtitle={(a) => `Latest ${a.length} actions`}
      search={(x) => `${x.user_identifier} ${x.action} ${x.affected_record}`}
      keyOf={(x) => x.audit_id}
      map={(x) => ({
        title: String(x.action).replace(/_/g, ' '), subtitle: `${x.user_identifier} · ${x.affected_record}`,
        meta: `${fmtDate(x.timestamp)} ${new Date(x.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        body: x.new_value ? fmtValue(x.new_value) : undefined,
      })}
      emptyText="No audit entries."
      emptyIcon="shield-outline"
    />
  );
}
