// Small fetch helper for the admin panel: JSON in, JSON out, readable errors.
export async function api<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      cache: 'no-store',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 413) throw new Error('The file is too big. The limit is 4 MB.');
    throw new Error(data?.error || `Something went wrong (${res.status}).`);
  }
  return data as T;
}

export interface UploadedFile {
  _id: string;
  filename: string;
  mime: string;
  size: number;
  createdAt?: string;
}

export async function upload(file: File): Promise<{ url: string }> {
  if (file.size > 4 * 1024 * 1024) throw new Error('The file is too big. The limit is 4 MB.');
  const form = new FormData();
  form.append('file', file);
  return api<{ url: string }>('/api/admin/media', 'POST', form);
}
