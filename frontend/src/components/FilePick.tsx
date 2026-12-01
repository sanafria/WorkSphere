import React, { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import type { PickedFile } from '../utils/upload';
import { Button, Muted } from './ui';
import { colors, fonts, radius, spacing } from '../theme';

type Props = { value: PickedFile | null; onChange: (f: PickedFile | null) => void; pdfOnly?: boolean; label: string; testID: string };

/** Pick a file from the device or snap a photo. With pdfOnly, photos are converted into a single-page PDF. */
export function FilePick({ value, onChange, pdfOnly, label, testID }: Props) {
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [explain, setExplain] = useState(false);
  const [err, setErr] = useState('');

  const pickFile = async () => {
    setErr('');
    const r = await DocumentPicker.getDocumentAsync({ type: pdfOnly ? 'application/pdf' : '*/*', copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    if (a.size && a.size > 10 * 1024 * 1024) { setErr('File must be 10 MB or smaller'); return; }
    onChange({ uri: a.uri, name: a.name, type: a.mimeType || (pdfOnly ? 'application/pdf' : 'application/octet-stream'), size: a.size });
  };

  const fromPhoto = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!pdfOnly) {
      const name = asset.fileName || `photo_${Date.now()}.jpg`;
      onChange({ uri: asset.uri, name, type: asset.mimeType || 'image/jpeg', size: asset.fileSize });
      return;
    }
    const html = `<html><body style="margin:0;display:flex;align-items:center;justify-content:center"><img src="data:image/jpeg;base64,${asset.base64}" style="max-width:100%;max-height:100vh"/></body></html>`;
    const { uri } = await Print.printToFileAsync({ html, base64: false });
    onChange({ uri, name: `certificate_${Date.now()}.pdf`, type: 'application/pdf' });
  };

  const openCamera = async () => {
    setErr(''); setExplain(false);
    let perm = await ImagePicker.getCameraPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { setBlocked(!perm.canAskAgain); if (perm.canAskAgain) setErr('Camera access is needed to photograph the document.'); return; }
    setBusy(true);
    try {
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, base64: !!pdfOnly });
      if (!r.canceled && r.assets?.[0]) await fromPhoto(r.assets[0]);
    } catch (e: any) { setErr(e.message || 'Could not capture photo'); } finally { setBusy(false); }
  };

  const openGallery = async () => {
    setErr('');
    setBusy(true);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, base64: !!pdfOnly });
      if (!r.canceled && r.assets?.[0]) await fromPhoto(r.assets[0]);
    } catch (e: any) { setErr(e.message || 'Could not open photos'); } finally { setBusy(false); }
  };

  const native = Platform.OS !== 'web';
  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      <Muted>{label}</Muted>
      {value ? (
        <View style={styles.file} testID={`${testID}-selected`}>
          <Ionicons name={value.type.includes('pdf') ? 'document-text' : value.type.startsWith('image') ? 'image' : 'document'} size={22} color={colors.brand} />
          <Text style={styles.name} numberOfLines={1}>{value.name}</Text>
          <Text style={styles.remove} onPress={() => onChange(null)} testID={`${testID}-remove`}>Remove</Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {native && <Button title="Camera" icon="camera-outline" variant="secondary" style={{ flex: 1 }} loading={busy} onPress={() => setExplain(true)} testID={`${testID}-camera`} />}
          {native && <Button title="Photos" icon="images-outline" variant="secondary" style={{ flex: 1 }} onPress={openGallery} testID={`${testID}-gallery`} />}
          <Button title="Files" icon="folder-open-outline" variant="secondary" style={{ flex: 1 }} onPress={pickFile} testID={`${testID}-files`} />
        </View>
      )}
      {explain && !value && (
        <View style={styles.explain} testID={`${testID}-camera-explain`}>
          <Muted>Take a clear photo of the document.{pdfOnly ? ' It will be saved as a PDF automatically.' : ''}</Muted>
          <Button title="Open camera" icon="camera" onPress={openCamera} testID={`${testID}-camera-continue`} />
        </View>
      )}
      {pdfOnly && <Muted>PDF up to 10 MB.{native ? ' Photos are converted to PDF.' : ''}</Muted>}
      {!!err && <Text style={styles.err}>{err}</Text>}
      {blocked && <Button title="Open Settings to allow camera" variant="secondary" icon="settings-outline" onPress={() => Linking.openSettings()} testID={`${testID}-open-settings`} />}
    </View>
  );
}

const styles = StyleSheet.create({
  file: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surfaceSecondary, minHeight: 48 },
  name: { flex: 1, fontFamily: fonts.text, fontSize: 14, color: colors.onSurface },
  remove: { fontFamily: fonts.text, fontWeight: '700', color: colors.error, fontSize: 13, padding: 6 },
  explain: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.brandSoft },
  err: { fontFamily: fonts.text, color: colors.error, fontSize: 13 },
});
