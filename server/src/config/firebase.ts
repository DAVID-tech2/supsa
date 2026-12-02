import admin from 'firebase-admin';
import { env } from './env.js';

let initialized = false;
let firebaseEnabled = false;

export function initFirebaseAdmin(): void {
  if (initialized) return;
  initialized = true;

  try {
    if (env.firebaseServiceAccountJson) {
      const serviceAccount = JSON.parse(env.firebaseServiceAccountJson);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      admin.firestore().settings({ ignoreUndefinedProperties: true });
      firebaseEnabled = true;
      console.log('[Firebase Admin] Initialized via FIREBASE_SERVICE_ACCOUNT_JSON');
      return;
    }

    if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebaseProjectId,
          clientEmail: env.firebaseClientEmail,
          privateKey: env.firebasePrivateKey,
        }),
      });
      admin.firestore().settings({ ignoreUndefinedProperties: true });
      firebaseEnabled = true;
      console.log('[Firebase Admin] Initialized via service account fields');
      return;
    }

    console.warn(
      '[Firebase Admin] Credentials not configured yet. Running with local persistent JSON store (.data/supsa-db.json) for development.'
    );
  } catch (err) {
    console.error('[Firebase Admin] Failed to initialize:', err);
    firebaseEnabled = false;
  }
}

export function isFirebaseConfigured(): boolean {
  return firebaseEnabled;
}

export function getAdminAuth(): admin.auth.Auth | null {
  return firebaseEnabled ? admin.auth() : null;
}

export function getAdminDb(): admin.firestore.Firestore | null {
  return firebaseEnabled ? admin.firestore() : null;
}
