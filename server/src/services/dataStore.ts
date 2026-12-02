import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getAdminDb, isFirebaseConfigured } from '../config/firebase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../.data');
const DB_FILE = process.env.SUPSA_DB_FILE
  ? path.resolve(process.env.SUPSA_DB_FILE)
  : path.join(DATA_DIR, 'supsa-db.json');

type CollectionMap = Record<string, Record<string, Record<string, unknown>>>;

let memoryCache: CollectionMap | null = null;

function ensureLocalDb(): CollectionMap {
  if (memoryCache) return memoryCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      memoryCache = JSON.parse(raw) as CollectionMap;
      return memoryCache;
    } catch {
      memoryCache = {};
      return memoryCache;
    }
  }
  memoryCache = {};
  return memoryCache;
}

function persistLocalDb(): void {
  if (!memoryCache) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(memoryCache, null, 2), 'utf8');
}

export function resetLocalDbForTests(customPath?: string): void {
  memoryCache = {};
  if (customPath && fs.existsSync(customPath)) {
    fs.unlinkSync(customPath);
  }
}

export function generateId(): string {
  return crypto.randomUUID();
}

export async function listCollection<T extends { id: string }>(
  collectionName: string
): Promise<T[]> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection(collectionName).get();
    return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
  }
  const store = ensureLocalDb();
  const col = store[collectionName] || {};
  return Object.entries(col).map(([id, data]) => ({ ...(data as T), id }));
}

export async function getDocument<T extends { id: string }>(
  collectionName: string,
  id: string
): Promise<T | null> {
  const db = getAdminDb();
  if (db) {
    const doc = await db.collection(collectionName).doc(id).get();
    if (!doc.exists) return null;
    return { ...(doc.data() as T), id: doc.id };
  }
  const store = ensureLocalDb();
  const item = store[collectionName]?.[id];
  return item ? ({ ...(item as T), id }) : null;
}

export async function setDocument<T extends { id: string }>(
  collectionName: string,
  id: string,
  data: T
): Promise<T> {
  const db = getAdminDb();
  if (db) {
    await db.collection(collectionName).doc(id).set(data, { merge: false });
    return { ...data, id };
  }
  const store = ensureLocalDb();
  if (!store[collectionName]) store[collectionName] = {};
  store[collectionName][id] = { ...data, id } as unknown as Record<string, unknown>;
  persistLocalDb();
  return { ...data, id };
}

export async function updateDocument<T extends { id: string }>(
  collectionName: string,
  id: string,
  patch: Partial<T>
): Promise<T | null> {
  const db = getAdminDb();
  if (db) {
    const ref = db.collection(collectionName).doc(id);
    const existing = await ref.get();
    if (!existing.exists) return null;
    await ref.update(patch as Record<string, unknown>);
    const updated = await ref.get();
    return { ...(updated.data() as T), id: updated.id };
  }
  const store = ensureLocalDb();
  const existing = store[collectionName]?.[id];
  if (!existing) return null;
  const merged = { ...existing, ...patch, id };
  store[collectionName][id] = merged;
  persistLocalDb();
  return merged as unknown as T;
}

export async function deleteDocument(
  collectionName: string,
  id: string
): Promise<boolean> {
  const db = getAdminDb();
  if (db) {
    const ref = db.collection(collectionName).doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  }
  const store = ensureLocalDb();
  if (!store[collectionName]?.[id]) return false;
  delete store[collectionName][id];
  persistLocalDb();
  return true;
}

/**
 * Atomic secret-ballot transaction.
 * Ensures one voter record per (electionId, uid) and creates a completely unlinked ballot doc.
 */
export async function castSecretBallotTransaction(params: {
  electionId: string;
  uid: string;
  choices: Record<string, string>;
}): Promise<{ ballotId: string; votedAt: string }> {
  const { electionId, uid, choices } = params;
  const voterRecordId = `${electionId}_${uid}`;
  const ballotId = crypto.randomUUID();
  const now = new Date().toISOString();

  const db = getAdminDb();
  if (db) {
    await db.runTransaction(async (tx) => {
      const voterRef = db.collection('electionVoterRecords').doc(voterRecordId);
      const voterSnap = await tx.get(voterRef);
      if (voterSnap.exists) {
        throw new Error('ALREADY_VOTED');
      }
      const ballotRef = db.collection('electionBallots').doc(ballotId);
      tx.set(voterRef, {
        id: voterRecordId,
        electionId,
        uid,
        votedAt: now,
      });
      tx.set(ballotRef, {
        id: ballotId,
        electionId,
        choices,
        submittedAt: now,
      });
    });
    return { ballotId, votedAt: now };
  }

  // Local dev transactional guarantee (single-process atomic write)
  const store = ensureLocalDb();
  if (!store.electionVoterRecords) store.electionVoterRecords = {};
  if (!store.electionBallots) store.electionBallots = {};

  if (store.electionVoterRecords[voterRecordId]) {
    throw new Error('ALREADY_VOTED');
  }

  store.electionVoterRecords[voterRecordId] = {
    id: voterRecordId,
    electionId,
    uid,
    votedAt: now,
  };
  store.electionBallots[ballotId] = {
    id: ballotId,
    electionId,
    choices,
    submittedAt: now,
  };
  persistLocalDb();
  return { ballotId, votedAt: now };
}

export function getStorageMode(): 'firestore' | 'local-dev-store' {
  return isFirebaseConfigured() ? 'firestore' : 'local-dev-store';
}
