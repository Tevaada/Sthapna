import { validateChannelRecords } from "./channelModel";

const databaseName = "sthapna-workspace-channels";
const storeName = "workspaces";

function openChannels() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(new Error("Unable to open channel storage."));
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Channel storage is blocked. Close other tabs and retry."));
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close();
      else resolve(db);
    };
  });
}

async function transact(mode, operation) {
  const db = await openChannels();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let result;
      let reason;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(reason ?? new Error("The channel operation was rejected. Your changes were not saved."));
      function handle(request, apply) {
        request.onsuccess = () => {
          try {
            result = apply(request.result);
          } catch (error) {
            reason = error;
            tx.abort();
          }
        };
      }
      operation(tx.objectStore(storeName), handle);
    });
  } finally {
    db.close();
  }
}

export function accessChannelRecords(workspaceId, update) {
  return transact(update ? "readwrite" : "readonly", (store, handle) => {
    handle(store.get(workspaceId), (stored) => {
      const records = stored === undefined ? [] : stored;
      validateChannelRecords(workspaceId, records);
      if (!update) return records;
      const next = update(records);
      validateChannelRecords(workspaceId, next);
      if (next !== records) store.put(next, workspaceId);
      return next;
    });
  });
}

export function pruneChannelWorkspaces(existingIds) {
  return transact("readwrite", (store, handle) => {
    handle(store.getAllKeys(), (keys) => {
      for (const key of keys) if (!existingIds.has(key)) store.delete(key);
    });
  });
}
