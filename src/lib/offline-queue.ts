"use client";

export interface OfflineQueuedShot {
  id: string;
  slug: string;
  guestId: string;
  guestName: string;
  filmStock: string;
  contentType: "image/webp" | "image/jpeg" | "video/mp4" | "video/webm";
  blob: Blob;
  createdAt: number;
}

const DB_NAME = "kapsul-offline-queue";
const STORE_NAME = "pending-shots";
const DB_VERSION = 1;

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB not supported"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open error"));
  });
}

export async function enqueueOfflineShot(
  item: Omit<OfflineQueuedShot, "id" | "createdAt">
): Promise<OfflineQueuedShot> {
  const db = await openQueueDb();
  const record: OfflineQueuedShot = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Queue write failed"));
    };
  });
}

export async function listOfflineShotsForSlug(
  slug: string
): Promise<OfflineQueuedShot[]> {
  try {
    const db = await openQueueDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const all = (req.result as OfflineQueuedShot[]) ?? [];
        resolve(
          all
            .filter((item) => item.slug === slug)
            .sort((a, b) => a.createdAt - b.createdAt)
        );
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error("Queue read failed"));
      };
    });
  } catch {
    return [];
  }
}

export async function removeOfflineShot(id: string): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore cleanup errors
  }
}
