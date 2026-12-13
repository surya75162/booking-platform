import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: typeof users.$inferSelect;
}

const OWNER_ADMIN_EMAILS = new Set(
  [
    'surya75162@gmail.com',
    ...(process.env['ADMIN_EMAIL'] ? process.env['ADMIN_EMAIL'].split(',') : []),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, async () => {
    if (!req.user) return;
    try {
      const uid = req.user.uid;
      const email = (req.user.email ?? '').toLowerCase();
      const displayName = req.user.name ?? '';
      const isConfiguredOwner = OWNER_ADMIN_EMAILS.has(email);

      const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
      let userRow = existing[0];

      if (!userRow) {
        const inserted = await db
          .insert(users)
          .values({
            uid,
            email,
            displayName,
            role: isConfiguredOwner ? 'admin' : 'visitor',
          })
          .onConflictDoUpdate({
            target: users.uid,
            set: { email, displayName },
          })
          .returning();
        userRow = inserted[0];
      } else if (isConfiguredOwner && userRow.role !== 'admin') {
        const updated = await db
          .update(users)
          .set({ role: 'admin', email, displayName })
          .where(eq(users.uid, uid))
          .returning();
        userRow = updated[0];
      }

      if (!userRow || userRow.role !== 'admin') {
        res.status(403).json({
          error: 'Forbidden: Administrator access is restricted to verified business owners.',
        });
        return;
      }

      req.dbUser = userRow;
      next();
    } catch (error) {
      console.error('Admin verification failed:', error);
      res.status(500).json({ error: 'Unable to verify administrator privileges.' });
    }
  });
};
