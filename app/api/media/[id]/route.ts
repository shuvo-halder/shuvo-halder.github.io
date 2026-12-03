// Public: serves an uploaded file. The content of an id never changes, so it
// can be cached for a long time (Vercel's CDN then spares the database).
import { NextRequest, NextResponse } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { dbConnect } from '../../../../lib/db';
import { MediaModel } from '../../../../lib/models';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!isValidObjectId(params.id) || !(await dbConnect())) {
    return new NextResponse('Not found', { status: 404 });
  }
  const doc = await MediaModel.findById(params.id);
  if (!doc) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(new Uint8Array(doc.data as Buffer), {
    headers: {
      'Content-Type': doc.mime,
      'Content-Disposition': `inline; filename="${doc.filename}"`,
      'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
