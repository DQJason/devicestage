import type { DeviceStageState, LocalPreviewRecord, PersistenceStatus } from '../domain/types';

const DATABASE_NAME = 'devicestage-local';
const DATABASE_VERSION = 1;
const STATE_STORE = 'state';
const PREVIEW_STORE = 'previews';
const META_STORE = 'metadata';
const SNAPSHOT_KEY = 'current';
const FALLBACK_STATE_KEY = 'devicestage:fallback-snapshot:v1';
const PREFERENCES_KEY = 'devicestage:preferences:v1';

export type PersistenceDriver = PersistenceStatus['driver'];

export interface LoadSnapshotResult {
  state: DeviceStageState | null;
  driver: PersistenceDriver;
  error: string | null;
}

export interface SmallPreferences {
  reducedMotion?: boolean;
  displayScale?: number;
  lastRoute?: string;
}

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function hasLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const key = 'devicestage:storage-probe';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/** Opens the local DeviceStage database. It never requests network access. */
export async function openDeviceStageDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDB()) throw new Error('IndexedDB is unavailable in this browser context.');

  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STATE_STORE)) database.createObjectStore(STATE_STORE);
      if (!database.objectStoreNames.contains(PREVIEW_STORE)) database.createObjectStore(PREVIEW_STORE, { keyPath: 'id' });
      if (!database.objectStoreNames.contains(META_STORE)) database.createObjectStore(META_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open the DeviceStage database.'));
    request.onblocked = () => reject(new Error('The DeviceStage database upgrade is blocked by another tab.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction was aborted.'));
  });
}

/** Loads the most recent structured snapshot, preferring IndexedDB. */
export async function loadDeviceStageSnapshot(): Promise<LoadSnapshotResult> {
  if (hasIndexedDB()) {
    try {
      const database = await openDeviceStageDatabase();
      const transaction = database.transaction(STATE_STORE, 'readonly');
      const state = (await requestResult(transaction.objectStore(STATE_STORE).get(SNAPSHOT_KEY))) as DeviceStageState | undefined;
      database.close();
      if (state) return { state, driver: 'indexeddb', error: null };
    } catch (error) {
      const fallback = loadFallbackSnapshot();
      if (fallback) return { state: fallback, driver: 'localstorage', error: messageFrom(error) };
      return { state: null, driver: 'memory', error: messageFrom(error) };
    }
  }

  const fallback = loadFallbackSnapshot();
  return {
    state: fallback,
    driver: fallback ? 'localstorage' : 'memory',
    error: fallback ? 'IndexedDB unavailable; restored the emergency local snapshot.' : 'Local structured persistence is unavailable.',
  };
}

/** Persists a serializable application snapshot and returns the active driver. */
export async function saveDeviceStageSnapshot(state: DeviceStageState): Promise<PersistenceDriver> {
  const snapshot: DeviceStageState = {
    ...state,
    hydrated: true,
    toast: null,
    screens: state.screens.map((screen) =>
      screen.sourceReference?.startsWith('blob:')
        ? { ...screen, sourceReference: null, previewState: 'relink_required' }
        : screen,
    ),
    persistence: { ...state.persistence, state: 'ready', error: null },
  };

  if (hasIndexedDB()) {
    try {
      const database = await openDeviceStageDatabase();
      const transaction = database.transaction([STATE_STORE, META_STORE], 'readwrite');
      transaction.objectStore(STATE_STORE).put(snapshot, SNAPSHOT_KEY);
      transaction.objectStore(META_STORE).put(new Date().toISOString(), 'lastSavedAt');
      await transactionComplete(transaction);
      database.close();
      clearFallbackSnapshot();
      return 'indexeddb';
    } catch (error) {
      if (saveFallbackSnapshot(snapshot)) return 'localstorage';
      throw new Error(`Unable to persist DeviceStage: ${messageFrom(error)}`);
    }
  }

  if (saveFallbackSnapshot(snapshot)) return 'localstorage';
  throw new Error('No local persistence driver is available.');
}

/** Removes all local DeviceStage workspaces, previews, and small preferences. */
export async function clearDeviceStagePersistence(): Promise<void> {
  clearFallbackSnapshot();
  if (hasLocalStorage()) window.localStorage.removeItem(PREFERENCES_KEY);
  if (!hasIndexedDB()) return;

  await new Promise<void>((resolve, reject) => {
    const request = window.indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Unable to reset the DeviceStage database.'));
    request.onblocked = () => reject(new Error('Close other DeviceStage tabs before resetting the demo.'));
  });
}

/** Stores a supported local preview Blob independently from screen metadata. */
export async function putLocalPreview(record: LocalPreviewRecord): Promise<void> {
  const database = await openDeviceStageDatabase();
  const transaction = database.transaction(PREVIEW_STORE, 'readwrite');
  transaction.objectStore(PREVIEW_STORE).put(record);
  await transactionComplete(transaction);
  database.close();
}

export async function getLocalPreview(id: string): Promise<LocalPreviewRecord | null> {
  const database = await openDeviceStageDatabase();
  const transaction = database.transaction(PREVIEW_STORE, 'readonly');
  const result = (await requestResult(transaction.objectStore(PREVIEW_STORE).get(id))) as LocalPreviewRecord | undefined;
  database.close();
  return result ?? null;
}

export async function listLocalPreviews(): Promise<LocalPreviewRecord[]> {
  const database = await openDeviceStageDatabase();
  const transaction = database.transaction(PREVIEW_STORE, 'readonly');
  const result = (await requestResult(transaction.objectStore(PREVIEW_STORE).getAll())) as LocalPreviewRecord[];
  database.close();
  return result;
}

export async function removeLocalPreview(id: string): Promise<void> {
  const database = await openDeviceStageDatabase();
  const transaction = database.transaction(PREVIEW_STORE, 'readwrite');
  transaction.objectStore(PREVIEW_STORE).delete(id);
  await transactionComplete(transaction);
  database.close();
}

/** LocalStorage is reserved for these small interface preferences during normal operation. */
export function saveSmallPreferences(preferences: SmallPreferences): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // Preferences are non-critical; structured data remains in IndexedDB.
  }
}

export function loadSmallPreferences(): SmallPreferences {
  if (!hasLocalStorage()) return {};
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    return raw ? (JSON.parse(raw) as SmallPreferences) : {};
  } catch {
    return {};
  }
}

function saveFallbackSnapshot(state: DeviceStageState): boolean {
  if (!hasLocalStorage()) return false;
  try {
    window.localStorage.setItem(FALLBACK_STATE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function loadFallbackSnapshot(): DeviceStageState | null {
  if (!hasLocalStorage()) return null;
  try {
    const raw = window.localStorage.getItem(FALLBACK_STATE_KEY);
    return raw ? (JSON.parse(raw) as DeviceStageState) : null;
  } catch {
    return null;
  }
}

function clearFallbackSnapshot(): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(FALLBACK_STATE_KEY);
  } catch {
    // Nothing else can safely be done when storage is denied.
  }
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
