import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/src/api';
import { list } from '@/src/hooks';
import { uploadForm, PickedFile } from '@/src/utils/upload';
import { downloadAndShare } from '@/src/utils/download';
import { FilePick } from '@/src/components/FilePick';
import { Badge, Button, Card, Chips, Field, fmtDate, H, IconButton, Muted, Screen, StateView } from '@/src/components/ui';
import { Sheet } from '@/src/components/Sheet';
import { useToast } from '@/src/components/Toast';

const CATS = ['Academic', 'Research', 'Administrative', 'Certificates'] as const;
type Cat = (typeof CATS)[number];
const PATH = '/faculty/me/documents';

export default function Documents() {
  const q = useApi<any[]>(PATH);
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState<'all' | Cat>('all');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<Cat>('Academic');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [del, setDel] = useState<any | null>(null);
  const all = list(q.data);
  const items = all.filter((d) => f === 'all' || String(d.category).toLowerCase() === f.toLowerCase());
  const refresh = () => qc.invalidateQueries({ queryKey: [PATH] });

  const upload = async () => {
    if (!title.trim() || !file) { toast('Add a title and choose a file', 'error'); return; }
    setSaving(true);
    try {
      await uploadForm(PATH, 'document', file, { title: title.trim(), category: cat });
      refresh(); setOpen(false); setTitle(''); setFile(null);
      toast('Document uploaded');
    } catch (e: any) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const share = async (d: any) => {
    setBusy(d.document_id);
    try { await downloadAndShare(`${PATH}/${d.document_id}/download`, d.file_name || `${d.title}`, d.mime_type || 'application/octet-stream'); }
    catch (e: any) { toast(e.message, 'error'); } finally { setBusy(null); }
  };
  const remove = async () => {
    if (!del) return;
    try { await api(`${PATH}/${del.document_id}`, { method: 'DELETE' }); refresh(); toast('Document deleted'); setDel(null); }
    catch (e: any) { toast(e.message, 'error'); }
  };

  return (
    <Screen back title="My documents" subtitle={`${all.length} document(s)`} refreshing={q.isRefetching} onRefresh={q.refetch} testID="documents-screen"
      right={<IconButton icon="cloud-upload-outline" onPress={() => setOpen(true)} testID="upload-document-button" />}
      stickyBelowHeader={<Chips value={f} onChange={setF} testIDPrefix="documents-filter" options={[{ key: 'all', label: 'All' }, ...CATS.map((c) => ({ key: c, label: c }))]} />}>
      <StateView loading={q.isLoading} error={q.error} onRetry={q.refetch} empty={!q.isLoading && !q.error && !items.length} emptyText={all.length ? 'No documents in this category.' : 'No documents yet. Tap the upload icon to add one.'} emptyIcon="folder-open-outline" />
      {items.map((d, i) => (
        <Card key={d.document_id} index={i} testID={`document-${d.document_id}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}><H style={{ fontSize: 15 }}>{d.title}</H><Muted>{d.file_name || ''}</Muted></View>
            <Badge label={d.category} tone="neutral" />
          </View>
          <Muted>Uploaded {fmtDate(d.uploaded_at || d.created_at)}{d.file_size ? ` · ${(Number(d.file_size) / 1024 / 1024).toFixed(2)} MB` : ''}</Muted>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Download / share" icon="share-outline" style={{ flex: 1 }} loading={busy === d.document_id} onPress={() => share(d)} testID={`document-share-${d.document_id}`} />
            <Button title="Delete" variant="secondary" onPress={() => setDel(d)} testID={`document-delete-${d.document_id}`} />
          </View>
        </Card>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Upload document" testID="document-upload-sheet">
        <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Lesson plan – DBMS" testID="document-title-input" />
        <Chips flush value={cat} onChange={setCat} testIDPrefix="document-category" options={CATS.map((c) => ({ key: c, label: c }))} />
        <FilePick label="File" value={file} onChange={setFile} testID="document-file" />
        <Button title="Upload" icon="cloud-upload" onPress={upload} loading={saving} testID="document-upload-submit" />
      </Sheet>
      <Sheet visible={!!del} onClose={() => setDel(null)} title="Delete document?" testID="document-delete-sheet">
        <Muted>{del?.title} will be permanently removed.</Muted>
        <Button title="Delete" variant="danger" onPress={remove} testID="document-delete-confirm" />
        <Button title="Cancel" variant="secondary" onPress={() => setDel(null)} testID="document-delete-cancel" />
      </Sheet>
    </Screen>
  );
}
