import { NextRequest, NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import type { Database } from '../../../../lib/models';
import { guardAdmin } from '../../../../lib/auth';
import { getCollection } from '../../../../lib/admin-config';
import { sanitize } from '../../../../lib/admin-sanitize';
import { mergeSettings } from '../../../../lib/site-settings';
import { defaultsFor, fail, refreshSite, saveError, serialize } from '../../../../lib/admin-store';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ collection: string }> };

function lookup(db: Database, key: string) {
  const config = getCollection(key);
  return config && Object.hasOwn(db.collections, key) ? { config, model: db.collections[key] } : null;
}

/** Lists: an array of entries. Singletons (site, profile): one object. */
export async function GET(_req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params.collection);
  if (!found) return fail('Unknown section.', 404);
  const { config, model } = found;
  if (config.singleton) {
    const doc = await model.findOne().sort({ createdAt: 1 }).lean();
    const saved = doc ? serialize(doc) : {};
    if (config.key === 'site') return NextResponse.json(mergeSettings(saved));
    return NextResponse.json({ ...defaultsFor(config.key)[0], ...saved });
  }
  const sort: Record<string, 1 | -1> = config.key === 'messages' ? { createdAt: -1 } : { order: 1, createdAt: 1 };
  const docs = await model.find().sort(sort).limit(500).lean();
  return NextResponse.json(docs.map(serialize));
}

/** Create an entry. It goes to the end of the list. */
export async function POST(req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params.collection);
  if (!found || found.config.singleton || found.config.hidden) return fail('Unknown section.', 404);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail('Nothing to save.');
  const result = sanitize(found.config, body, true);
  if ('error' in result) return fail(result.error);
  try {
    const last = (await found.model.findOne().sort({ order: -1 }).lean()) as { order?: number } | null;
    const created = await found.model.create({ ...result.data, order: (last?.order ?? 0) + 1 });
    refreshSite();
    return NextResponse.json(serialize(created.toObject()), { status: 201 });
  } catch (err) {
    return saveError(err);
  }
}

/** Save a singleton (site, profile). */
export async function PUT(req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params.collection);
  if (!found?.config.singleton) return fail('Unknown section.', 404);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail('Nothing to save.');
  const result = sanitize(found.config, body, false);
  if ('error' in result) return fail(result.error);
  try {
    const { model } = found;
    const current = await model.findOne().sort({ createdAt: 1 }).lean();
    const saved = await model
      .findOneAndUpdate(
        current ? { _id: (current as { _id: unknown })._id } : {},
        { $set: result.data },
        { new: true, upsert: true, runValidators: true },
      )
      .lean();
    refreshSite();
    return NextResponse.json(serialize(saved));
  } catch (err) {
    return saveError(err);
  }
}

/** { ids: [...] } saves a new order. { action: "defaults" } loads the built-in content. */
export async function PATCH(req: NextRequest, { params: pendingParams }: Ctx) {
  const params = await pendingParams;
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const found = lookup(db, params.collection);
  if (!found || found.config.hidden) return fail('Unknown section.', 404);
  const { config, model } = found;
  const body = await req.json().catch(() => ({}));

  if (body?.action === 'defaults') {
    const docs = defaultsFor(config.key);
    if (!docs.length) return fail('This section has no default content.');
    try {
      // Insert first, delete after: a failed insert must not lose the old entries.
      const old = await model.find().select('_id').lean();
      const oldIds = old.map((d) => (d as { _id: unknown })._id);
      const hasSlug = config.fields.some((f) => f.type === 'slug');
      if (hasSlug) await model.updateMany({ _id: { $in: oldIds } }, { $unset: { slug: 1 } });
      await model.insertMany(docs);
      await model.deleteMany({ _id: { $in: oldIds } });
      refreshSite();
      return NextResponse.json({ ok: true, count: docs.length });
    } catch (err) {
      return saveError(err);
    }
  }

  const ids: unknown = body?.ids;
  if (config.singleton || !Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && isValidObjectId(id))) {
    return fail('Could not read the new order.');
  }
  if (ids.length) {
    await model.bulkWrite(
      ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i + 1 } } } })),
    );
  }
  refreshSite();
  return NextResponse.json({ ok: true });
}
