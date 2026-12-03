// Change the admin email and password. All other signed-in devices are logged out.
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { allowTry, clearTries, getAdminSession, guardAdmin, startSession } from '../../../../lib/auth';
import { AdminModel } from '../../../../lib/models';
import { fail, saveError } from '../../../../lib/admin-store';

export async function PUT(req: NextRequest) {
  const blocked = await guardAdmin();
  if (blocked) return blocked;
  const session = await getAdminSession();
  if (!session) return fail('Please sign in again.', 401);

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
  if (!(await allowTry(key, 8, 15))) return fail('Too many tries. Wait 15 minutes and try again.', 429);
  const admin = await AdminModel.findOne({ email: session.email });
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) {
    return fail('Your current password is wrong.', 403);
  }
  await clearTries(key);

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
