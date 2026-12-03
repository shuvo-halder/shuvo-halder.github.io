import { NextResponse } from 'next/server';
import { getContent } from '../../../lib/content';

export const dynamic = 'force-static';
export const revalidate = 60;

// Public read-only API: the published site content as JSON.
export async function GET() {
  const content = await getContent();
  const visible = Object.fromEntries(
    Object.entries(content).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.filter((x: { published?: boolean }) => x.published !== false) : value,
    ]),
  );
  return NextResponse.json(visible);
}
