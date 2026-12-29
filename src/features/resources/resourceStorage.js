import { validateResource } from "./resourceModel";

const database = "sthapna-workspace-resources";
const metadataStore = "resources";
const fileStore = "files";

function openResources() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(metadataStore, { keyPath: ["workspaceId", "id"] }).createIndex("workspace", "workspaceId");
      request.result.createObjectStore(fileStore);
    };
    request.onerror = () => reject(new Error("Could not open resource storage."));
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Resource storage is blocked. Close other tabs and try again."));
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close();
      else resolve(db);
    };
  });
}

async function transaction(mode, operation) {
  const db = await openResources();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([metadataStore, fileStore], mode);
      let result;
      let reason;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(reason ?? new Error("The resource transaction was rejected. Try again."));
      function apply(callback) {
        try {
          result = callback();
        } catch (error) {
          reason = error;
          try { tx.abort(); } catch { /* The transaction may already be aborted. */ }
        }
      }
      const handle = (request, callback) => {
        request.onsuccess = () => apply(() => callback(request.result));
      };
      apply(() => operation(tx.objectStore(metadataStore), tx.objectStore(fileStore), handle));
    });
  } finally {
    db.close();
  }
}

export function listStoredResources(workspaceId) {
  return transaction("readonly", (metadata, files, handle) => {
    handle(metadata.index("workspace").getAll(workspaceId), (records) =>
      records.map((record) => validateResource(record, workspaceId)));
  });
}

export function readStoredResource(workspaceId, id, includeBytes = false) {
  const key = [workspaceId, id];
  return transaction("readonly", (metadata, files, handle) => {
    handle(metadata.get(key), (stored) => {
      if (stored === undefined) throw new Error("This resource is unavailable.");
      const record = validateResource(stored, workspaceId, id);
      if (includeBytes && record.kind === "file") {
        handle(files.get(key), (blob) => ({ record, blob }));
      }
      return { record };
    });
  });
}

export function mutateStoredResource(workspaceId, id, change) {
  const key = [workspaceId, id];
  return transaction("readwrite", (metadata, files, handle) => {
    handle(metadata.get(key), (stored) => {
      const previous = stored === undefined ? null : validateResource(stored, workspaceId, id);
      const { record, blob } = change(previous);
      if (record === previous) return previous;
      if (record === null) {
        metadata.delete(key);
        files.delete(key);
      } else {
        validateResource(record, workspaceId, id);
        if (previous) metadata.put(record);
        else metadata.add(record);
        if (blob) files.add(blob, key);
      }
      return record;
    });
  });
}

export function pruneStoredResources(workspaceIds) {
  return transaction("readwrite", (metadata, files, handle) => {
    // Sweep both stores so damaged or incomplete data cannot leave orphaned bytes
    // behind when its workspace is deleted.
    for (const store of [metadata, files]) {
      handle(store.getAllKeys(), (keys) => {
        for (const key of keys) {
          if (!Array.isArray(key) || key.length !== 2 || !workspaceIds.has(key[0])) store.delete(key);
        }
      });
    }
  });
}
