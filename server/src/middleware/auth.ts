import type { NextFunction, Request, Response } from 'express';
import type { Permission, UserRecord, UserRole } from '../types/index.js';
import { verifyBearerToken } from '../services/authService.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserRecord;
    }
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearer(req);
  if (token) {
    try {
      const user = await verifyBearerToken(token);
      if (user) req.user = user;
    } catch {
      // Ignore invalid optional token
    }
  }
  next();
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = await verifyBearerToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  if (user.accountStatus !== 'active') {
    res.status(403).json({ error: 'Account is suspended. Contact SUPSA Executive.' });
    return;
  }
  req.user = user;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient role privileges.' });
      return;
    }
    next();
  };
}

export function requirePermission(...required: Permission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.user.role === 'super_admin') {
      next();
      return;
    }
    if (req.user.role !== 'admin' && req.user.role !== 'lecturer') {
      res.status(403).json({ error: 'Administrative permission required.' });
      return;
    }
    const hasAll = required.every((p) => req.user!.permissions.includes(p));
    if (!hasAll) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}
