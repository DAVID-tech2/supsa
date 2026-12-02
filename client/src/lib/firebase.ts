import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signOut, type Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function isFirebaseClientConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export function getFirebaseClientAuth(): Auth | null {
  if (!isFirebaseClientConfigured()) return null;
  if (!app) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
  return auth;
}

export async function signInFirebaseIfTokenProvided(customToken?: string | null) {
  const fbAuth = getFirebaseClientAuth();
  if (!fbAuth || !customToken) return;
  try {
    await signInWithCustomToken(fbAuth, customToken);
  } catch (err) {
    console.warn('[Firebase Client] Custom token sign-in skipped:', err);
  }
}

export async function signOutFirebaseClient() {
  const fbAuth = getFirebaseClientAuth();
  if (!fbAuth) return;
  try {
    await signOut(fbAuth);
  } catch {
    // Ignore
  }
}

