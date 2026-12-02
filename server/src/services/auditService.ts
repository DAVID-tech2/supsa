import type { AdministrativeLog } from '../types/index.js';
import { generateId, listCollection, setDocument } from './dataStore.js';

export async function logAdminAction(params: {
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<AdministrativeLog> {
  const entry: AdministrativeLog = {
    id: generateId(),
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    targetCollection: params.targetCollection,
    targetId: params.targetId,
    summary: params.summary,
    timestamp: new Date().toISOString(),
  };
  await setDocument('administrativeLogs', entry.id, entry);
  return entry;
}

export async function getRecentAdminLogs(limit = 50): Promise<AdministrativeLog[]> {
  const logs = await listCollection<AdministrativeLog>('administrativeLogs');
  return logs
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit);
}
