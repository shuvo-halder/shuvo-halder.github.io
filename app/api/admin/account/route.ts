// Change the admin email and password. All other signed-in devices are logged out.
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { allowTry, clearTries, guardAdmin, startSession } from '../../../../lib/auth';
import { fail, saveError } from '../../../../lib/admin-store';

export async function PUT(req: NextRequest) {
  const access = await guardAdmin();
  if (access instanceof NextResponse) return access;
  const { db, session } = access;

  const body = await req.json().catch(() => ({}));
  const current = String(body?.currentPassword || '');
  const email = String(body?.email || '').trim().toLowerCase();
  const next = String(body?.newPassword || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email.');
  // bcrypt only reads the first 72 bytes of a password.
  if (next && (next.length < 10 || Buffer.byteLength(next) > 72)) {
    return fail('The new password must be 10 to 72 characters.');
  }

  const key = `account:${session.email}`;
  if (!(await allowTry(db, key, 8, 15))) return fail('Too many tries. Wait 15 minutes and try again.', 429);
  const admin = await db.admin.findOne({ email: session.email });
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) {
    return fail('Your current password is wrong.', 403);
  }
  await clearTries(db, key);

  admin.email = email;
  if (next) admin.passwordHash = await bcrypt.hash(next, 12);
  admin.sessionsValidFrom = new Date();
  try {
    await admin.save();
  } catch (err) {
    return saveError(err);
  }
  await startSession(email);
  return NextResponse.json({ ok: true, email });
}
