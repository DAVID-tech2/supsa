import { initFirebaseAdmin } from '../config/firebase.js';
import { ensureInitialSeedData } from './initialData.js';
import { getStorageMode } from '../services/dataStore.js';

async function run() {
  initFirebaseAdmin();
  console.log(`[SUPSA Seed] Storage mode: ${getStorageMode()}`);
  await ensureInitialSeedData();
  console.log('[SUPSA Seed] Initial verified SUPSA records ensured successfully.');
  process.exit(0);
}

run().catch((err) => {
  console.error('[SUPSA Seed] Error:', err);
  process.exit(1);
});
