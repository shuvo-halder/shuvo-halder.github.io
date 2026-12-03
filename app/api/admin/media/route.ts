// Uploads (photos, PDFs) are kept in MongoDB because Vercel has no writable disk.
import { NextRequest, NextResponse } from 'next/server';
import { guardAdmin } from '../../../../lib/auth';
import { fail, saveError, serialize } from '../../../../lib/admin-store';

export const dynamic = 'force-dynamic';

// Vercel refuses request bodies over 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
// Atlas free tier holds 512 MB in total; leave plenty for the content.
const MAX_TOTAL = 200 * 1024 * 1024;

/** File type from the first bytes, never from the name the browser sent. */
function detect(buf: Buffer): string | null {
  const ascii = (a: number, b: number) => buf.subarray(a, b).toString('latin1');
  if (buf.length < 16) return null;
  if (buf[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a') return 'image/gif';
  if (ascii(0, 5) === '%PDF-') return 'application/pdf';
  return null;
}

export async function GET() {
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const docs = await db.media.find().select('-data').sort({ createdAt: -1 }).limit(300).lean();
  return NextResponse.json(docs.map(serialize));
}

export async function POST(req: NextRequest) {
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db } = access;
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return fail('Choose a file first.');
  if (file.size > MAX_BYTES) return fail('The file is too big. The limit is 4 MB.', 413);
  const data = Buffer.from(await file.arrayBuffer());
  const mime = detect(data);
  if (!mime) return fail('Only PNG, JPG, WebP, GIF and PDF files can be uploaded.');

  const [used] = await db.media.aggregate([{ $group: { _id: null, total: { $sum: '$size' } } }]);
  if ((used?.total || 0) + data.length > MAX_TOTAL) return fail('Upload space is full. Delete old files first.');

  const filename = (file.name || 'file').replace(/[^\w.\- ]+/g, '_').slice(-100);
  try {
    const doc = await db.media.create({ filename, mime, size: data.length, data });
    return NextResponse.json(
      { _id: String(doc._id), filename, mime, size: data.length, url: `/api/media/${doc._id}` },
      { status: 201 },
    );
  } catch (err) {
    return saveError(err);
  }
}
