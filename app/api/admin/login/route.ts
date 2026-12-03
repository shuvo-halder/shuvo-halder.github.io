import { NextRequest, NextResponse } from 'next/server';
import { allowTry, checkAdminCredentials, clearTries, clientIp, dbDown, startSession } from '../../../../lib/auth';
import { dbConnect } from '../../../../lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.slice(0, 200) : '';
    const password = typeof body?.password === 'string' ? body.password.slice(0, 200) : '';
    if (!email || !password) {
      return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
    }
    if ((process.env.JWT_SECRET || '').length < 32) {
      return NextResponse.json(
        { error: 'JWT_SECRET is missing or shorter than 32 characters. Add it in Vercel, then redeploy.' },
        { status: 500 },
      );
    }
    if (!(await dbConnect())) return dbDown();

    const key = `login:${clientIp(req)}`;
    if (!(await allowTry(key, 8, 15))) {
      return NextResponse.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, { status: 429 });
    }
    const adminEmail = await checkAdminCredentials(email, password);
    if (!adminEmail) {
      return NextResponse.json({ error: 'Wrong email or password.' }, { status: 401 });
    }
    await clearTries(key);
    await startSession(adminEmail);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('admin login failed:', err);
    return NextResponse.json({ error: 'Sign in failed. Please try again.' }, { status: 500 });
  }
}
