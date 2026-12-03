import { NextRequest, NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import type { Database } from '../../../../../lib/models';
import { guardAdmin } from '../../../../../lib/auth';
import { getCollection } from '../../../../../lib/admin-config';
import { sanitize } from '../../../../../lib/admin-sanitize';
import { fail, refreshSite, saveError, serialize } from '../../../../../lib/admin-store';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ collection: string; id: string }> };

function lookup(db: Database, { collection, id }: Awaited<Ctx['params']>) {
  const config = getCollection(collection);
  if (!config || config.singleton || !Object.hasOwn(db.collections, collection) || !isValidObjectId(id)) return null;
  return { config, model: db.collections[collection] };
}

export async function PUT(req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params);
  if (!found) return fail('Not found.', 404);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail('Nothing to save.');
  const result = sanitize(found.config, body, false);
  if ('error' in result) return fail(result.error);
  try {
    const updated = await found.model
      .findByIdAndUpdate(params.id, { $set: result.data }, { new: true, runValidators: true })
      .lean();
    if (!updated) return fail('This entry no longer exists.', 404);
    if (!found.config.hidden) refreshSite();
    return NextResponse.json(serialize(updated));
  } catch (err) {
    return saveError(err);
  }
}

export async function DELETE(_req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params);
  if (!found) return fail('Not found.', 404);
  const deleted = await found.model.findByIdAndDelete(params.id).lean();
  if (!deleted) return fail('This entry no longer exists.', 404);
  if (!found.config.hidden) refreshSite();
  return NextResponse.json({ ok: true });
}
