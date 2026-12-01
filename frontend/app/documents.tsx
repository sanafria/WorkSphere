import { ListScreen } from '@/src/components/ListScreen';
import { fmtDate } from '@/src/components/ui';

export default function Documents() {
  return (
    <ListScreen
      title="My documents" testID="documents-screen" path="/faculty/me/documents"
      search={(d) => `${d.title || ''} ${d.file_name || ''} ${d.category || ''}`}
      keyOf={(d, i) => d.document_id ?? i}
      map={(d) => ({ title: d.title || d.file_name || 'Document', subtitle: [d.category || d.document_type, d.file_name].filter(Boolean).join(' · '), meta: `Uploaded ${fmtDate(d.uploaded_at || d.created_at)}` })}
      emptyText="No documents uploaded yet. Upload from the web portal."
      emptyIcon="folder-open-outline"
    />
  );
}
