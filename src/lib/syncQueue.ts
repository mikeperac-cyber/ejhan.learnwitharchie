import type {
  MasteryState,
  Sm2Card,
  StudySession,
  SyncQueueEntry,
  TimerResult,
  TopicAttempt,
} from '../types';

const DB_NAME = 'learn-with-archie';
// v2 is additive: same store name + keyPath, onupgradeneeded only creates the
// store when missing, so v1 queued entries are preserved untouched.
const DB_VERSION = 2;
const STORE_NAME = 'sync_queue';

type QueuePayload =
  | StudySession
  | TimerResult
  | TopicAttempt
  | MasteryState
  | Sm2Card;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
        });
        store.createIndex('synced', 'synced', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
}

export async function enqueueMutation(
  type: SyncQueueEntry['type'],
  payload: QueuePayload,
): Promise<SyncQueueEntry> {
  const db = await openDatabase();

  const entry: SyncQueueEntry = {
    id: generateId(),
    type,
    payload,
    createdAt: new Date().toISOString(),
    synced: false,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.add(entry);

    transaction.oncomplete = () => {
      db.close();
      resolve(entry);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function getPendingEntries(): Promise<SyncQueueEntry[]> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    // Booleans are not valid IndexedDB keys per W3C spec (IDBKeyRange.only(false)
    // throws DataError). Read from the store and filter !entry.synced in memory.
    const request = store.getAll();

    request.onsuccess = () => {
      db.close();
      const all = (request.result as SyncQueueEntry[]) ?? [];
      const pending = all
        .filter((entry) => !entry.synced)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      resolve(pending);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function markAsSynced(entryId: string): Promise<void> {
  return markEntriesAsSynced([entryId]);
}

export async function markEntriesAsSynced(entryIds: string[]): Promise<void> {
  if (entryIds.length === 0) {
    return;
  }
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    for (const entryId of entryIds) {
      const getRequest = store.get(entryId);
      getRequest.onsuccess = () => {
        const entry = getRequest.result as SyncQueueEntry | undefined;
        if (entry) {
          entry.synced = true;
          store.put(entry);
        }
      };
    }

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function removeEntry(entryId: string): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.delete(entryId);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function clearSyncedEntries(): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.openCursor();

    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        const entry = cursor.value as SyncQueueEntry | undefined;
        if (entry?.synced) {
          store.delete(cursor.primaryKey);
        }
        cursor.continue();
      }
    };

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export const getUnsyncedEntries = getPendingEntries;

export async function flushToSupabase(
  flushCallback: (entries: SyncQueueEntry[]) => Promise<void>,
): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') {
      return;
    }
    const pendingEntries = await getPendingEntries();

    if (pendingEntries.length === 0) {
      return;
    }

    await flushCallback(pendingEntries);
    await markEntriesAsSynced(pendingEntries.map((entry) => entry.id));
    await clearSyncedEntries();
  } catch (error) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('archie:sync-error', { detail: error }));
    }
  }
}

export function registerOnlineSyncListener(
  flushCallback: (entries: SyncQueueEntry[]) => Promise<void>,
): () => void {
  const handleOnline = (): void => {
    void flushToSupabase(flushCallback);
  };

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    handleOnline();
  }

  window.addEventListener('online', handleOnline);
  return () => {
    window.removeEventListener('online', handleOnline);
  };
}


