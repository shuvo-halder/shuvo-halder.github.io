import { NextRequest, NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { guardAdmin } from '../../../../../lib/auth';
import { COLLECTIONS, MediaModel } from '../../../../../lib/models';
import { EDITABLE } from '../../../../../lib/admin-config';
import { fail } from '../../../../../lib/admin-store';

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const blocked = await guardAdmin();
  if (blocked) return blocked;
  if (!isValidObjectId(params.id)) return fail('Not found.', 404);

  // A file that the website still shows must not disappear.
  const url = `/api/media/${params.id}`;
  for (const config of EDITABLE) {
    const keys = config.fields.filter((f) => f.type === 'image' || f.type === 'file').map((f) => f.key);
    if (!keys.length) continue;
    const used = await COLLECTIONS[config.key].exists({ $or: keys.map((k) => ({ [k]: url })) });
    if (used) return fail(`This file is used in ${config.label}. Change it there first.`, 409);
  }
  const deleted = await MediaModel.findByIdAndDelete(params.id).select('_id').lean();
  if (!deleted) return fail('This file no longer exists.', 404);
  return NextResponse.json({ ok: true });
}
