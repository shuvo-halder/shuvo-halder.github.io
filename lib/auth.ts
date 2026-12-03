// Admin authentication (Node runtime). Passwords are stored only as bcrypt
// hashes in the Admin collection. Token signing lives in lib/jwt.ts so the
// Edge middleware can use it without importing mongoose.
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getRequestDatabase } from './db';
import type { Database } from './models';
import { COOKIE_NAME, signAdminToken, verifyAdminToken } from './jwt';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

export async function startSession(email: string) {
  (await cookies()).set(COOKIE_NAME, await signAdminToken(email), { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 });
}

export async function endSession() {
  (await cookies()).set(COOKIE_NAME, '', { ...cookieOptions, maxAge: 0 });
}

interface AdminDoc {
  _id: unknown;
  email: string;
  passwordHash: string;
  sessionsValidFrom?: Date;
}

/**
 * The signed-in admin, or null. When the database answers, the account must
 * still exist and the token must be newer than the last password change.
 */
export async function getAdminSession(database?: Database | null): Promise<{ email: string } | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const session = token ? await verifyAdminToken(token) : null;
  if (!session) return null;
  const db = database === undefined ? await getRequestDatabase() : database;
  if (!db) return { email: session.email };
  const admin = (await db.admin.findOne({ email: session.email }).lean()) as AdminDoc | null;
  if (!admin) return null;
  // Token times are whole seconds, so compare whole seconds.
  const validFrom = admin.sessionsValidFrom ? Math.floor(admin.sessionsValidFrom.getTime() / 1000) : 0;
  return session.issuedAt >= validFrom ? { email: session.email } : null;
}

/** Guard for every admin API route: session + working database. */
export async function guardAdmin() {
  const db = await getRequestDatabase();
  const session = await getAdminSession(db);
  if (!session) {
    return NextResponse.json({ error: 'Your session has ended. Please sign in again.' }, { status: 401 });
  }
  if (!db) return dbDown();
  return { db, session };
}

export function dbDown() {
  return NextResponse.json(
    { error: 'Cannot reach the database. Check MONGODB_URI and Network Access in MongoDB Atlas.' },
    { status: 503 },
  );
}

/** Verify a login. Returns the admin email on success, null otherwise. */
export async function checkAdminCredentials(db: Database, email: string, password: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD || '';
  const matchesEnv = Boolean(envEmail && envPass) && normalized === envEmail && password === envPass;

  // Forgot the password: set ADMIN_RESET=true in Vercel, sign in once with
  // ADMIN_EMAIL / ADMIN_PASSWORD, then remove it.
  if (matchesEnv && isResetMode()) {
    const passwordHash = await bcrypt.hash(password, 12);
    await db.admin.updateOne({ email: normalized }, { email: normalized, passwordHash }, { upsert: true });
    return normalized;
  }

  const admin = (await db.admin.findOne({ email: normalized }).lean()) as AdminDoc | null;
  if (admin) return (await bcrypt.compare(password, admin.passwordHash)) ? admin.email : null;

  // Very first login: no admin exists yet, so the env account becomes it.
  if (matchesEnv && (await db.admin.countDocuments()) === 0) {
    await db.admin.create({ email: normalized, passwordHash: await bcrypt.hash(password, 12) });
    return normalized;
  }
  return null;
}

export function isResetMode(): boolean {
  return process.env.ADMIN_RESET === 'true';
}

// ---------------------------------------------------------------- rate limit

export function clientIp(req: NextRequest): string {
  return req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
}

/** Count one try. Returns false once `max` tries were used in the window. */
export async function allowTry(db: Database, key: string, max: number, minutes: number): Promise<boolean> {
  const now = new Date();
  // TTL deletion runs about once a minute, so drop an expired row ourselves.
  await db.rateLimit.deleteOne({ key, expiresAt: { $lte: now } });
  const bump = () =>
    db.rateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + minutes * 60_000) } },
      { upsert: true, new: true },
    ).lean();
  // Two first tries at the same instant can both insert; the loser retries.
  const row = (await bump().catch(bump)) as unknown as { count: number };
  return row.count <= max;
}

export async function clearTries(db: Database, key: string) {
  await db.rateLimit.deleteOne({ key });
}
