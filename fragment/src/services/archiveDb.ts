import { DEFAULT_PROFILE, SEED_FRAGMENTS } from '../data/seedFragments';
import {
  ArchiveExportBundle,
  CuratorProfile,
  FragmentCollection,
  FragmentItem,
} from '../types/fragment';

const DB_NAME = 'fragment_archive_db';
const DB_VERSION = 2;
const STORE_FRAGMENTS = 'fragments';
const STORE_COLLECTIONS = 'collections';
const STORE_PROFILE = 'profile';
const STORE_META = 'meta';

const LS_FRAGMENTS_KEY = 'fragment_archive_items_v1';
const LS_COLLECTIONS_KEY = 'fragment_archive_collections_v1';
const LS_PROFILE_KEY = 'fragment_archive_profile_v1';
const LS_SEEDED_KEY = 'fragment_archive_seeded_v1';

function isIndexedDBAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_FRAGMENTS)) {
        const fragStore = db.createObjectStore(STORE_FRAGMENTS, { keyPath: 'id' });
        fragStore.createIndex('createdAt', 'createdAt', { unique: false });
        fragStore.createIndex('type', 'type', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_COLLECTIONS)) {
        const colStore = db.createObjectStore(STORE_COLLECTIONS, { keyPath: 'id' });
        colStore.createIndex('order', 'order', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PROFILE)) {
        db.createObjectStore(STORE_PROFILE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runTransaction<T>(
  db: IDBDatabase,
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = executor(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function sortByCreatedDesc(items: FragmentItem[]): FragmentItem[] {
    return items.map((item) => item.imageData?.startsWith('/src/assets/images/')
    ? { ...item, imageData: import.meta.env.BASE_URL + item.imageData.slice(1) }
    : item).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function sortCollections(items: FragmentCollection[]): FragmentCollection[] {
  return [...items].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function initializeArchive(): Promise<{
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  profile: CuratorProfile;
}> {
  if (!isIndexedDBAvailable()) {
    return initializeLocalFallback();
  }

  try {
    const db = await openDatabase();

    const seededMeta = await runTransaction<{ key: string; value: boolean } | undefined>(
      db,
      STORE_META,
      'readonly',
      (store) => store.get('seeded')
    );

    if (!seededMeta) {
      const tx = db.transaction([STORE_FRAGMENTS, STORE_PROFILE, STORE_META], 'readwrite');
      const fragStore = tx.objectStore(STORE_FRAGMENTS);
      const profileStore = tx.objectStore(STORE_PROFILE);
      const metaStore = tx.objectStore(STORE_META);

      for (const item of SEED_FRAGMENTS) {
        fragStore.put(item);
      }
      profileStore.put({ key: 'curator', ...DEFAULT_PROFILE });
      metaStore.put({ key: 'seeded', value: true });

      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }

    const [fragments, collections, profile] = await Promise.all([
      getAllFragments(),
      getAllCollections(),
      getProfile(),
    ]);

    return { fragments, collections, profile };
  } catch {
    return initializeLocalFallback();
  }
}

function initializeLocalFallback(): {
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  profile: CuratorProfile;
} {
  const seeded = localStorage.getItem(LS_SEEDED_KEY);
  if (!seeded) {
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify(SEED_FRAGMENTS));
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(DEFAULT_PROFILE));
    localStorage.setItem(LS_SEEDED_KEY, 'true');
  }
  const rawFrags = localStorage.getItem(LS_FRAGMENTS_KEY);
  const rawCols = localStorage.getItem(LS_COLLECTIONS_KEY);
  const rawProfile = localStorage.getItem(LS_PROFILE_KEY);
  const fragments: FragmentItem[] = rawFrags ? JSON.parse(rawFrags) : SEED_FRAGMENTS;
  const collections: FragmentCollection[] = rawCols ? JSON.parse(rawCols) : [];
  const profile: CuratorProfile = rawProfile ? JSON.parse(rawProfile) : DEFAULT_PROFILE;
  return {
    fragments: sortByCreatedDesc(fragments),
    collections: sortCollections(collections),
    profile,
  };
}

export async function getAllFragments(): Promise<FragmentItem[]> {
  if (!isIndexedDBAvailable()) {
    const raw = localStorage.getItem(LS_FRAGMENTS_KEY);
    return sortByCreatedDesc(raw ? JSON.parse(raw) : []);
  }
  try {
    const db = await openDatabase();
    const all = await runTransaction<FragmentItem[]>(db, STORE_FRAGMENTS, 'readonly', (store) =>
      store.getAll()
    );
    return sortByCreatedDesc(all || []);
  } catch {
    const raw = localStorage.getItem(LS_FRAGMENTS_KEY);
    return sortByCreatedDesc(raw ? JSON.parse(raw) : []);
  }
}

export async function saveFragment(item: FragmentItem): Promise<void> {
  if (!isIndexedDBAvailable()) {
    const list = await getAllFragments();
    const idx = list.findIndex((f) => f.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.unshift(item);
    }
    if (item.isFeatured) {
      for (let i = 0; i < list.length; i += 1) {
        if (list[i].id !== item.id && list[i].isFeatured) {
          list[i] = { ...list[i], isFeatured: false };
        }
      }
    }
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify(list));
    return;
  }

  const db = await openDatabase();
  if (item.isFeatured) {
    const existing = await getAllFragments();
    const tx = db.transaction(STORE_FRAGMENTS, 'readwrite');
    const store = tx.objectStore(STORE_FRAGMENTS);
    for (const f of existing) {
      if (f.id !== item.id && f.isFeatured) {
        store.put({ ...f, isFeatured: false });
      }
    }
    store.put(item);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return;
  }

  await runTransaction(db, STORE_FRAGMENTS, 'readwrite', (store) => store.put(item));
}

export async function deleteFragmentById(id: string): Promise<void> {
  const existingCollections = await getAllCollections();
  const updatedCollections = existingCollections
    .filter((c) => c.fragmentIds.includes(id))
    .map((c) => ({
      ...c,
      fragmentIds: c.fragmentIds.filter((fid) => fid !== id),
      updatedAt: new Date().toISOString(),
    }));

  if (!isIndexedDBAvailable()) {
    const list = (await getAllFragments()).filter((f) => f.id !== id);
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify(list));
    if (updatedCollections.length > 0) {
      const merged = existingCollections.map(
        (c) => updatedCollections.find((u) => u.id === c.id) || c
      );
      localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify(merged));
    }
    return;
  }

  const db = await openDatabase();
  const tx = db.transaction([STORE_FRAGMENTS, STORE_COLLECTIONS], 'readwrite');
  tx.objectStore(STORE_FRAGMENTS).delete(id);
  const colStore = tx.objectStore(STORE_COLLECTIONS);
  for (const c of updatedCollections) {
    colStore.put(c);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllCollections(): Promise<FragmentCollection[]> {
  if (!isIndexedDBAvailable()) {
    const raw = localStorage.getItem(LS_COLLECTIONS_KEY);
    return sortCollections(raw ? JSON.parse(raw) : []);
  }
  try {
    const db = await openDatabase();
    if (!db.objectStoreNames.contains(STORE_COLLECTIONS)) return [];
    const all = await runTransaction<FragmentCollection[]>(
      db,
      STORE_COLLECTIONS,
      'readonly',
      (store) => store.getAll()
    );
    return sortCollections(all || []);
  } catch {
    const raw = localStorage.getItem(LS_COLLECTIONS_KEY);
    return sortCollections(raw ? JSON.parse(raw) : []);
  }
}

export async function saveCollection(collection: FragmentCollection): Promise<void> {
  if (!isIndexedDBAvailable()) {
    const list = await getAllCollections();
    const idx = list.findIndex((c) => c.id === collection.id);
    if (idx >= 0) {
      list[idx] = collection;
    } else {
      list.push(collection);
    }
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify(list));
    return;
  }

  const db = await openDatabase();
  await runTransaction(db, STORE_COLLECTIONS, 'readwrite', (store) => store.put(collection));
}

export async function saveAllCollections(collections: FragmentCollection[]): Promise<void> {
  if (!isIndexedDBAvailable()) {
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify(collections));
    return;
  }

  const db = await openDatabase();
  const tx = db.transaction(STORE_COLLECTIONS, 'readwrite');
  const store = tx.objectStore(STORE_COLLECTIONS);
  store.clear();
  for (const col of collections) {
    store.put(col);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCollectionById(id: string): Promise<void> {
  // Deletes ONLY the collection record, never the underlying fragments.
  if (!isIndexedDBAvailable()) {
    const list = (await getAllCollections()).filter((c) => c.id !== id);
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify(list));
    return;
  }

  const db = await openDatabase();
  await runTransaction(db, STORE_COLLECTIONS, 'readwrite', (store) => store.delete(id));
}

export async function setFragmentCollections(
  fragmentId: string,
  targetCollectionIds: string[]
): Promise<FragmentCollection[]> {
  const existing = await getAllCollections();
  const now = new Date().toISOString();
  const targetSet = new Set(targetCollectionIds);

  const updated = existing.map((col) => {
    const hasFrag = col.fragmentIds.includes(fragmentId);
    const shouldHave = targetSet.has(col.id);
    if (hasFrag === shouldHave) return col;
    return {
      ...col,
      fragmentIds: shouldHave
        ? [...col.fragmentIds, fragmentId]
        : col.fragmentIds.filter((id) => id !== fragmentId),
      updatedAt: now,
    };
  });

  await saveAllCollections(updated);
  return sortCollections(updated);
}

export async function getProfile(): Promise<CuratorProfile> {
  if (!isIndexedDBAvailable()) {
    const raw = localStorage.getItem(LS_PROFILE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_PROFILE;
  }
  try {
    const db = await openDatabase();
    const rec = await runTransaction<(CuratorProfile & { key: string }) | undefined>(
      db,
      STORE_PROFILE,
      'readonly',
      (store) => store.get('curator')
    );
    if (!rec) return DEFAULT_PROFILE;
    const { key: _ignored, ...profile } = rec;
    void _ignored;
    return profile;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveProfile(profile: CuratorProfile): Promise<void> {
  if (!isIndexedDBAvailable()) {
    localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(profile));
    return;
  }
  const db = await openDatabase();
  await runTransaction(db, STORE_PROFILE, 'readwrite', (store) =>
    store.put({ key: 'curator', ...profile })
  );
}

export async function resetToSeedArchive(): Promise<{
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  profile: CuratorProfile;
}> {
  if (!isIndexedDBAvailable()) {
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify(SEED_FRAGMENTS));
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(DEFAULT_PROFILE));
    localStorage.setItem(LS_SEEDED_KEY, 'true');
    return {
      fragments: sortByCreatedDesc(SEED_FRAGMENTS),
      collections: [],
      profile: DEFAULT_PROFILE,
    };
  }

  const db = await openDatabase();
  const tx = db.transaction(
    [STORE_FRAGMENTS, STORE_COLLECTIONS, STORE_PROFILE, STORE_META],
    'readwrite'
  );
  const fragStore = tx.objectStore(STORE_FRAGMENTS);
  const colStore = tx.objectStore(STORE_COLLECTIONS);
  const profileStore = tx.objectStore(STORE_PROFILE);
  const metaStore = tx.objectStore(STORE_META);

  fragStore.clear();
  for (const item of SEED_FRAGMENTS) {
    fragStore.put(item);
  }
  colStore.clear();
  profileStore.put({ key: 'curator', ...DEFAULT_PROFILE });
  metaStore.put({ key: 'seeded', value: true });

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    fragments: sortByCreatedDesc(SEED_FRAGMENTS),
    collections: [],
    profile: DEFAULT_PROFILE,
  };
}

export async function importArchiveBundle(bundle: ArchiveExportBundle): Promise<{
  fragments: FragmentItem[];
  collections: FragmentCollection[];
  profile: CuratorProfile;
}> {
  if (!Array.isArray(bundle.fragments) || !bundle.profile) {
    throw new Error('유효한 FRAGMENT 백업 파일이 아닙니다.');
  }
  const importedCollections = Array.isArray(bundle.collections) ? bundle.collections : [];

  if (!isIndexedDBAvailable()) {
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify(bundle.fragments));
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify(importedCollections));
    localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(bundle.profile));
    return {
      fragments: sortByCreatedDesc(bundle.fragments),
      collections: sortCollections(importedCollections),
      profile: bundle.profile,
    };
  }

  const db = await openDatabase();
  const tx = db.transaction([STORE_FRAGMENTS, STORE_COLLECTIONS, STORE_PROFILE], 'readwrite');
  const fragStore = tx.objectStore(STORE_FRAGMENTS);
  const colStore = tx.objectStore(STORE_COLLECTIONS);
  const profileStore = tx.objectStore(STORE_PROFILE);

  fragStore.clear();
  for (const item of bundle.fragments) {
    fragStore.put(item);
  }
  colStore.clear();
  for (const col of importedCollections) {
    colStore.put(col);
  }
  profileStore.put({ key: 'curator', ...bundle.profile });

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    fragments: sortByCreatedDesc(bundle.fragments),
    collections: sortCollections(importedCollections),
    profile: bundle.profile,
  };
}

export async function deleteAllArchiveRecords(): Promise<{
  fragments: FragmentItem[];
  collections: FragmentCollection[];
}> {
  if (!isIndexedDBAvailable()) {
    localStorage.setItem(LS_FRAGMENTS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_COLLECTIONS_KEY, JSON.stringify([]));
    localStorage.setItem(LS_SEEDED_KEY, 'true');
    return { fragments: [], collections: [] };
  }

  const db = await openDatabase();
  const tx = db.transaction([STORE_FRAGMENTS, STORE_COLLECTIONS, STORE_META], 'readwrite');
  tx.objectStore(STORE_FRAGMENTS).clear();
  tx.objectStore(STORE_COLLECTIONS).clear();
  tx.objectStore(STORE_META).put({ key: 'seeded', value: true });

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return { fragments: [], collections: [] };
}

export async function estimateArchiveStorageBytes(
  fragments: FragmentItem[],
  collections: FragmentCollection[],
  profile: CuratorProfile
): Promise<{
  archiveBytes: number;
  quotaUsageBytes?: number;
  quotaTotalBytes?: number;
}> {
  const serialized = JSON.stringify({ fragments, collections, profile });
  const archiveBytes = new Blob([serialized]).size;

  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        archiveBytes,
        quotaUsageBytes: est.usage,
        quotaTotalBytes: est.quota,
      };
    } catch {
      return { archiveBytes };
    }
  }
  return { archiveBytes };
}

export function generateNextIssueNumber(existing: FragmentItem[]): string {
  const maxNum = existing.reduce((acc, item) => {
    const match = item.issueNumber.match(/\d+/);
    const num = match ? parseInt(match[0], 10) : 0;
    return Math.max(acc, num);
  }, 0);
  return `NO. ${String(maxNum + 1).padStart(3, '0')}`;
}

export async function compressImageFile(file: File, maxDimension = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}
