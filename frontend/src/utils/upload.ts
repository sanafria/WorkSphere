import { Platform } from 'react-native';
import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import { API_BASE, ApiError, getToken } from '../api';

export type PickedFile = { uri: string; name: string; type: string; size?: number };

/** Multipart upload to the WorkSphere API. Never sets Content-Type (boundary is added automatically). */
export async function uploadForm<T = any>(path: string, field: string, file: PickedFile, fields: Record<string, string | number> = {}): Promise<T> {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => form.append(k, String(v)));
  const headers: Record<string, string> = getToken() ? { Authorization: `Bearer ${getToken()}` } : {};
  let res: Response;
  try {
    if (Platform.OS === 'web') {
      const blob = await (await fetch(file.uri)).blob();
      form.append(field, blob, file.name);
      res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers, body: form });
    } else {
      form.append(field, new File(file.uri) as any, file.name);
      res = (await expoFetch(`${API_BASE}${path}`, { method: 'POST', headers, body: form as any })) as unknown as Response;
    }
  } catch {
    throw new ApiError('Upload failed. Check your connection and try again.', 0);
  }
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new ApiError(json.message || `Upload failed (${res.status})`, res.status);
  return json as T;
}
