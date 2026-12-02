const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const IMAGEKIT_ENDPOINT = (
  import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/gnl3sp2hb'
).replace(/\/+$/, '');

export function resolveMediaUrl(url: string): string {
  if (!url) return url;
  if (IMAGEKIT_ENDPOINT && url.startsWith(`${IMAGEKIT_ENDPOINT}/`)) {
    const relativePath = url.slice(IMAGEKIT_ENDPOINT.length + 1);
    return `${API_BASE}/uploads/ik/${relativePath}`;
  }
  return url;
}

function normalizeResponseMediaUrls<T>(value: T): T {
  if (typeof value === 'string') {
    return resolveMediaUrl(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeResponseMediaUrls(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = normalizeResponseMediaUrls(v);
    }
    return out as T;
  }
  return value;
}

const TOKEN_STORAGE_KEY = 'supsa_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { error: text || 'Unexpected response from server' };
  }

  if (!res.ok) {
    const msg =
      (typeof json.error === 'string' && json.error) ||
      `Request failed with status ${res.status}`;
    throw new ApiError(res.status, msg);
  }

  return normalizeResponseMediaUrls(json) as T;
}

export const MAX_UPLOAD_SIZE_MB = 25;
export const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

interface ImageKitAuthResponse {
  configured: boolean;
  mode: 'imagekit' | 'local-upload';
  publicKey?: string;
  urlEndpoint?: string;
  token?: string;
  expire?: number;
  signature?: string;
}

export async function uploadMediaFile(
  file: File,
  folder = '/supsa'
): Promise<{ url: string; fileName: string; provider: string }> {
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `File is too large (${sizeMb} MB). Maximum allowed size is ${MAX_UPLOAD_SIZE_MB} MB.`
    );
  }

  // Prefer direct browser-to-ImageKit multipart upload so large files bypass base64/JSON limits
  const auth = await apiRequest<ImageKitAuthResponse>('/uploads/imagekit-auth');
  if (
    auth.configured &&
    auth.publicKey &&
    auth.token &&
    auth.expire &&
    auth.signature
  ) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('publicKey', auth.publicKey);
    formData.append('signature', auth.signature);
    formData.append('expire', String(auth.expire));
    formData.append('token', auth.token);
    formData.append(
      'fileName',
      `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    );
    formData.append('folder', folder);

    const ikRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      body: formData,
    });
    const ikJson = (await ikRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    if (!ikRes.ok || typeof ikJson.url !== 'string') {
      const msg =
        (typeof ikJson.message === 'string' && ikJson.message) ||
        (typeof ikJson.error === 'string' && ikJson.error) ||
        `Upload failed with status ${ikRes.status}.`;
      throw new Error(msg);
    }

    return {
      url: resolveMediaUrl(ikJson.url),
      fileName: file.name,
      provider: 'imagekit',
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  return apiRequest<{ url: string; fileName: string; provider: string }>(
    '/uploads/upload',
    {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        dataUrl,
        folder,
      }),
    }
  );
}

