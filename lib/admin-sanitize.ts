// Server-side check for everything the admin panel saves: unknown fields are
// dropped, links must be safe, required fields must be filled.
import type { AdminCollection } from './admin-config';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSafeUrl(value: string): boolean {
  if (value === '') return true;
  if (/^https?:\/\/[^\s]+$/i.test(value)) return true;
  return /^\/(?![/\\])\S*$/.test(value);
}

function text(value: unknown): string {
  return (value == null ? '' : String(value)).trim().slice(0, 10000);
}

export type SanitizeResult = { data: Record<string, unknown> } | { error: string };

export function sanitize(
  config: AdminCollection,
  body: Record<string, unknown>,
  isNew: boolean,
): SanitizeResult {
  const data: Record<string, unknown> = {};
  for (const field of config.fields) {
    const value = body[field.key];
    if (!(field.key in body)) {
      if (isNew && field.required) return { error: `${field.label} is required.` };
      continue;
    }
    switch (field.type) {
      case 'number': {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0) return { error: `${field.label} must be a number, 0 or more.` };
        data[field.key] = n;
        break;
      }
      case 'checkbox':
        data[field.key] = value === true;
        break;
      case 'list':
        data[field.key] = (Array.isArray(value) ? value : String(value ?? '').split('\n')).map(text).filter(Boolean);
        break;
      case 'rows': {
        const rows: Record<string, unknown>[] = [];
        for (const raw of Array.isArray(value) ? value : []) {
          const source = (raw || {}) as Record<string, unknown>;
          const row: Record<string, unknown> = {};
          for (const col of field.columns || []) {
            if (col.type === 'number') {
              const n = Number(source[col.key]);
              if (!Number.isFinite(n) || n < 0) {
                return { error: `${field.label}: ${col.label} must be a number, 0 or more.` };
              }
              row[col.key] = n;
            } else {
              row[col.key] = text(source[col.key]);
            }
          }
          const filled = Object.values(row).some((v) => typeof v === 'string' && v !== '');
          if (!filled) continue;
          const first = field.columns?.[0];
          if (first && row[first.key] === '') return { error: `${field.label}: ${first.label} is empty.` };
          rows.push(row);
        }
        data[field.key] = rows;
        break;
      }
      case 'select': {
        const v = text(value);
        if (!field.options?.some((o) => o.value === v)) return { error: `${field.label}: choose one of the options.` };
        data[field.key] = v;
        break;
      }
      case 'url':
      case 'image':
      case 'file': {
        const v = text(value);
        if (!isSafeUrl(v)) return { error: `${field.label} must start with https:// or be an uploaded file.` };
        data[field.key] = v;
        break;
      }
      case 'email': {
        const v = text(value);
        if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { error: `${field.label} is not a valid email.` };
        data[field.key] = v;
        break;
      }
      case 'slug':
        data[field.key] = slugify(text(value));
        break;
      default:
        data[field.key] = text(value);
    }
    if (field.required && data[field.key] === '') return { error: `${field.label} is required.` };
  }

  // An empty slug is made from the title.
  for (const field of config.fields) {
    if (field.type !== 'slug') continue;
    if (data[field.key] || (!isNew && !(field.key in body))) continue;
    data[field.key] = slugify(String(data.title ?? '')) || `item-${Date.now().toString(36)}`;
  }
  return { data };
}
