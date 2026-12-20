import type { AiSettings, SectionKey } from './types';

type Sections = Record<SectionKey, unknown>;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = init.method ?? 'GET';
  const response = await fetch('/api/cms' + path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(method === 'GET' ? {} : { 'x-cms-request': '1' }),
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Request failed (' + response.status + ').');
  return data as T;
}

export function fetchSession() {
  return request<{ configured: boolean; authenticated: boolean }>('/session');
}

export function login(password: string) {
  return request<{ ok: true }>('/login', { method: 'POST', body: JSON.stringify({ password }) });
}

export function logout() {
  return request<{ ok: true }>('/logout', { method: 'POST' });
}

export function loadContent() {
  return request<{ sections: Sections }>('/content');
}

export function saveSection(section: SectionKey, value: unknown) {
  return request<{ ok: true; savedAt: string; ai?: AiSettings }>('/content/' + section, { method: 'PUT', body: JSON.stringify({ value }) });
}

export function publish() {
  return request<{ ok: boolean; output?: string; error?: string }>('/publish', { method: 'POST' });
}

type UploadResult = {
  src: string;
  small?: string;
  provenance: string;
  width: number;
  height: number;
};

function dataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(blob);
  });
}

async function render(file: File, maxWidth: number): Promise<{ url: string; width: number; height: number } | null> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
  if (!blob) throw new Error('This browser could not encode the image as WebP.');
  return { url: await dataUrl(blob), width, height };
}

export async function uploadImage(file: File): Promise<UploadResult> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Image is larger than 15 MB.');
  const full = await render(file, 1600);
  const small = full && full.width > 480 ? await render(file, 480) : null;
  if (!full) throw new Error('Could not process the image.');
  const name = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image';
  const result = await request<{ src: string; small?: string; provenance: string }>('/upload', {
    method: 'POST',
    body: JSON.stringify({ name, full: full.url, small: small?.url }),
  });
  return { ...result, width: full.width, height: full.height };
}
