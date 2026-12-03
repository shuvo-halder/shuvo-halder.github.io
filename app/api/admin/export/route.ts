// Backup: all content as one JSON file (uploads and the password are not included).
import { NextResponse } from 'next/server';
import { guardAdmin } from '../../../../lib/auth';
import { ADMIN_COLLECTIONS } from '../../../../lib/admin-config';
import { COLLECTIONS } from '../../../../lib/models';
import { serialize } from '../../../../lib/admin-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const blocked = await guardAdmin();
  if (blocked) return blocked;
  const out: Record<string, unknown> = {};
  for (const c of ADMIN_COLLECTIONS) out[c.key] = (await COLLECTIONS[c.key].find().lean()).map(serialize);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="portfolio-backup-${day}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
