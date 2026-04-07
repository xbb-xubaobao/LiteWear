import { AppState, AppStateStatus } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as SQLite from 'expo-sqlite';
import { syncOfflineOrders } from './engine';
import { getPendingSyncCount } from '@/db/queries';

const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes
const DEBOUNCE_MS = 3000; // Minimum 3 seconds between syncs

export type SyncCallback = (result: { pendingCount: number; isSyncing: boolean }) => void;

let syncLock = false;
let syncInterval: ReturnType<typeof setInterval> | null = null;
let lastSyncTimestamp = 0;

/**
 * Start the sync manager with automatic triggers.
 * Listens to network changes, app state changes, and periodic intervals.
 * Returns a cleanup function to stop all listeners.
 */
export function startSyncManager(
  db: SQLite.SQLiteDatabase,
  callback?: SyncCallback
): () => void {
  // 1. Listen to network changes → trigger sync when connected
  const netInfoUnsubscribe = NetInfo.addEventListener((state) => {
    if (state.isConnected) {
      trySync(db, callback);
    }
  });

  // 2. Listen to app state changes → trigger sync when app becomes active
  const appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
    if (nextAppState === 'active') {
      trySync(db, callback);
    }
  });

  // 3. Set interval for periodic sync (every 5 minutes)
  syncInterval = setInterval(() => {
    trySync(db, callback);
  }, SYNC_INTERVAL);

  // Initial sync check
  trySync(db, callback);

  // 5. Return cleanup function
  return () => {
    netInfoUnsubscribe();
    appStateSubscription.remove();
    if (syncInterval) {
      clearInterval(syncInterval);
      syncInterval = null;
    }
    syncLock = false;
  };
}

/**
 * Attempt to sync if not already syncing and there are pending orders.
 * Uses debounce to prevent rapid successive syncs.
 */
async function trySync(db: SQLite.SQLiteDatabase, callback?: SyncCallback) {
  // Check debounce
  const now = Date.now();
  if (now - lastSyncTimestamp < DEBOUNCE_MS) {
    return;
  }

  // Check syncLock
  if (syncLock) {
    return;
  }

  // Check if there are pending orders
  const pendingCount = await getPendingSyncCount(db);
  if (pendingCount === 0) {
    callback?.({ pendingCount: 0, isSyncing: false });
    return;
  }

  // Acquire lock
  syncLock = true;
  lastSyncTimestamp = now;
  callback?.({ pendingCount, isSyncing: true });

  try {
    const result = await syncOfflineOrders(db);
    const remainingCount = pendingCount - result.syncedCount;
    callback?.({ pendingCount: remainingCount, isSyncing: false });
  } catch (error) {
    // Sync failed, callback with error state
    callback?.({ pendingCount, isSyncing: false });
  } finally {
    syncLock = false;
  }
}
