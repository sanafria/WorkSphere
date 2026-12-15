import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { API_BASE, ApiError, getToken } from '../api';

/** Downloads an authenticated file from the API and opens the share sheet (native) or a download (web). */
export async function downloadAndShare(path: string, filename: string, mimeType = 'application/pdf', inline = false) {
  const headers: Record<string, string> = getToken() ? { Authorization: `Bearer ${getToken()}` } : {};
  const url = `${API_BASE}${path}`;
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (Platform.OS === 'web') {
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const j: any = await res.json().catch(() => ({}));
      throw new ApiError(j.message || `Download failed (${res.status})`, res.status);
    }
    const blobUrl = URL.createObjectURL(await res.blob());
    if (inline && window.open(blobUrl, '_blank')) { setTimeout(() => URL.revokeObjectURL(blobUrl), 60000); return; }
    const a = document.createElement('a');
    a.href = blobUrl; a.download = safe; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    return;
  }
  let file: File;
  try {
    file = await File.downloadFileAsync(url, new File(Paths.cache, safe), { headers, idempotent: true });
  } catch (e: any) {
    throw new ApiError(e?.message?.includes('404') ? 'File not found on server' : 'Download failed. Try again.', 0);
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: filename, UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined });
  } else {
    throw new ApiError('Sharing is not available on this device', 0);
  }
}
