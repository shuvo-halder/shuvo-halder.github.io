// Shared helpers for the admin API routes.
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { seedContent } from './seed-data';

/** Rebuild the public pages now, so an edit shows up right away. */
export function refreshSite() {
  revalidatePath('/', 'layout');
  revalidatePath('/sitemap.xml');
  revalidatePath('/api/content');
}

export function serialize(doc: unknown) {
  const { _id, __v, ...rest } = doc as Record<string, unknown>;
  return { ...rest, _id: String(_id) };
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function saveError(err: unknown) {
  const e = err as { code?: number; name?: string; message?: string };
  if (e.code === 11000) return fail('Another entry already uses this short id / page address. Choose a different one.');
  if (e.name === 'ValidationError') return fail(e.message || 'Some values are not valid.');
  console.error('admin save failed:', err);
  return fail('Could not save. Please try again.', 500);
}

/** Built-in content for a section, used by "Load default content". */
export function defaultsFor(key: string): Record<string, unknown>[] {
  const value = (seedContent as unknown as Record<string, unknown>)[key];
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  return value ? [value as Record<string, unknown>] : [];
}
