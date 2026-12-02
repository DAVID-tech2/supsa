import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { getAdminAuth, isFirebaseConfigured } from '../config/firebase.js';
import type { UserRecord } from '../types/index.js';
import { getDocument, listCollection, updateDocument } from './dataStore.js';

interface SignedPayload {
  uid: string;
  type: 'session' | 'first_login_challenge';
  exp: number;
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function base64UrlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function signToken(payload: SignedPayload): string {
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedToken(
  token: string,
  expectedType: SignedPayload['type']
): SignedPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SignedPayload;
    if (parsed.type !== expectedType) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function findUserByIdentifier(identifier: string): Promise<UserRecord | null> {
  const normalized = identifier.trim().toUpperCase();
  const users = await listCollection<UserRecord>('users');
  return users.find((u) => u.identifier.trim().toUpperCase() === normalized) || null;
}

export async function findUserByUid(uid: string): Promise<UserRecord | null> {
  const byId = await getDocument<UserRecord>('users', uid);
  if (byId) return byId;
  const users = await listCollection<UserRecord>('users');
  return users.find((u) => u.uid === uid) || null;
}

export async function verifyBearerToken(token: string): Promise<UserRecord | null> {
  // 1. Try Firebase ID token if Firebase Admin is configured
  const adminAuth = getAdminAuth();
  if (adminAuth) {
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const user = await findUserByUid(decoded.uid);
      if (user && user.accountStatus === 'active' && !user.mustChangePassword) {
        return user;
      }
    } catch {
      // Fall through to signed session token check
    }
  }

  // 2. Verify backend HMAC session token (used in local dev or first-login custom flow)
  const payload = verifySignedToken(token, 'session');
  if (!payload) return null;
  const user = await findUserByUid(payload.uid);
  if (!user || user.accountStatus !== 'active' || user.mustChangePassword) {
    return null;
  }
  return user;
}

export async function syncFirebaseUserAndClaims(params: {
  user: UserRecord;
  password?: string;
  verified?: boolean;
}): Promise<string | null> {
  const adminAuth = getAdminAuth();
  if (!adminAuth || !isFirebaseConfigured()) return null;

  const { user, password, verified = true } = params;
  try {
    let fbUser;
    try {
      fbUser = await adminAuth.getUser(user.uid);
      if (password) {
        await adminAuth.updateUser(user.uid, {
          password,
          disabled: user.accountStatus !== 'active',
          displayName: user.fullName,
        });
      }
    } catch {
      fbUser = await adminAuth.createUser({
        uid: user.uid,
        email: user.email,
        password: password || crypto.randomBytes(16).toString('hex'),
        displayName: user.fullName,
        disabled: user.accountStatus !== 'active',
      });
    }

    await adminAuth.setCustomUserClaims(fbUser.uid, {
      role: user.role,
      memberType: user.memberType,
      verified,
      accountStatus: user.accountStatus,
    });

    await updateDocument<UserRecord>('users', user.id, {
      uid: fbUser.uid,
      updatedAt: new Date().toISOString(),
    });

    return await adminAuth.createCustomToken(fbUser.uid);
  } catch (err) {
    console.error('[Firebase Auth Sync] Failed:', err);
    return null;
  }
}
