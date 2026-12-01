import { ListScreen } from '@/src/components/ListScreen';
import { fmtDate } from '@/src/components/ui';

export default function Imports() {
  return (
    <ListScreen
      title="Import history" testID="imports-screen" path="/admin/import/history"
      filters={[{ key: 'all', label: 'All', test: () => true }, ...['students', 'faculty', 'subjects'].map((t) => ({ key: t, label: t[0].toUpperCase() + t.slice(1), test: (x: any) => x.import_type === t }))]}
      keyOf={(x) => x.import_id}
      map={(x) => ({ title: x.filename, subtitle: `${x.import_type} · by ${x.imported_by_name}`, badge: x.status, meta: `${x.success_count}/${x.total_rows} rows imported${x.failure_count ? ` · ${x.failure_count} failed` : ''} · ${fmtDate(x.created_at)}` })}
      emptyText="No imports yet. Bulk import runs from the web portal."
      emptyIcon="cloud-upload-outline"
    />
  );
}
