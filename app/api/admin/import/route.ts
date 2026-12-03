// Restore a backup made by /api/admin/export. The whole file is checked first
// and written in one transaction: either everything is restored or nothing is.
import mongoose, { isValidObjectId } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '../../../../lib/auth';
import { ADMIN_COLLECTIONS, EDITABLE } from '../../../../lib/admin-config';
import { sanitize } from '../../../../lib/admin-sanitize';
import { fail, refreshSite, saveError } from '../../../../lib/admin-store';

export const dynamic = 'force-dynamic';

type Doc = Record<string, unknown>;
const isDoc = (v: unknown): v is Doc => typeof v === 'object' && v !== null && !Array.isArray(v);
const id = (v: unknown) =>
  new mongoose.Types.ObjectId(typeof v === 'string' && v.length === 24 && isValidObjectId(v) ? v : undefined);

function date(v: unknown): Date {
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export async function POST(req: NextRequest) {
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;

  const file: unknown = await req.json().catch(() => null);
  if (!isDoc(file) || !ADMIN_COLLECTIONS.every((c) => Array.isArray(file[c.key]))) {
    return fail('This is not a portfolio backup file.');
  }

  // ---- check everything before touching the database
  const ready: { key: string; docs: Doc[] }[] = [];
  const usedFiles = new Set<string>();
  for (const config of EDITABLE) {
    const rows = file[config.key] as unknown[];
    // No saved settings in the backup = keep the ones in use.
    if (config.singleton && rows.length === 0) continue;
    if (rows.length > 500) return fail(`${config.label}: too many entries in this file.`);
    const docs: Doc[] = [];
    const ids = new Set<string>();
    const slugs = new Set<string>();
    for (const [i, row] of (config.singleton ? rows.slice(0, 1) : rows).entries()) {
      const where = `${config.label}, entry ${i + 1}`;
      if (!isDoc(row)) return fail(`${where}: cannot be read.`);
      const filled = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null));
      const result = sanitize(config, filled, true);
      if ('error' in result) return fail(`${where}: ${result.error}`);
      const doc: Doc = { ...result.data, _id: id(row._id), createdAt: date(row.createdAt) };
      if (!config.singleton) doc.order = Number.isFinite(Number(row.order)) ? Number(row.order) : i + 1;
      if (ids.has(String(doc._id))) return fail(`${where}: is in the file twice.`);
      ids.add(String(doc._id));
      if (doc.slug !== undefined) {
        if (slugs.has(String(doc.slug))) return fail(`${where}: "${doc.slug}" is used twice.`);
        slugs.add(String(doc.slug));
      }
      for (const f of config.fields) {
        const match = /^\/api\/media\/([a-f0-9]{24})$/.exec(String(doc[f.key] ?? ''));
        if (match) usedFiles.add(match[1]);
      }
      docs.push(doc);
    }
    ready.push({ key: config.key, docs });
  }

  const messages: Doc[] = [];
  for (const row of (file.messages as unknown[]).slice(0, 5000)) {
    if (!isDoc(row)) return fail('Messages: one entry cannot be read.');
    const text = (key: string, max: number) => String(row[key] ?? '').slice(0, max);
    messages.push({
      _id: id(row._id),
      name: text('name', 100),
      email: text('email', 150),
      subject: text('subject', 200),
      message: text('message', 5000),
      read: row.read === true,
      createdAt: date(row.createdAt),
    });
  }

  try {
    // Unique indexes cannot be built inside the transaction, so make sure first.
    await Promise.all(ready.map(({ key }) => db.collections[key].init()));
    if (messages.length) await db.collections.messages.init();
    await db.connection.transaction(async (session) => {
      for (const { key, docs } of ready) {
        await db.collections[key].deleteMany({}, { session });
        if (docs.length) await db.collections[key].insertMany(docs, { session });
      }
      // Messages are only added, so nothing that arrived later is lost.
      if (messages.length) {
        await db.collections.messages.bulkWrite(
          messages.map(({ _id, ...rest }) => ({
            updateOne: {
              filter: { _id },
              update: { $setOnInsert: { ...rest, updatedAt: rest.createdAt } },
              upsert: true,
              timestamps: false,
            },
          })),
          { session },
        );
      }
    });
  } catch (err) {
    return saveError(err);
  }

  refreshSite();
  const found = await db.media.countDocuments({ _id: { $in: [...usedFiles] } });
  return NextResponse.json({
    ok: true,
    count: ready.reduce((n, r) => n + r.docs.length, 0),
    missingFiles: usedFiles.size - found,
  });
}
