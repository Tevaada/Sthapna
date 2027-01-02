// IndexedDB stores only coordination metadata. The actual records remain in localStorage.
const DATABASE_NAME = "sthapna-storage-coordination";
const STORE_NAME = "revisions";
const RECORD_KEY = "current";
const WAIT_TIMEOUT = 8000;

const COLLECTION_KEYS = [
  "sthapna_workspace_data",
  "sthapna_project_data",
  "sthapna_task_data",
];

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined" || !globalThis.crypto?.subtle) {
      reject(new Error("Browser storage coordination is unavailable."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Browser storage coordination is blocked. Please retry."));
    };
    request.onerror = () => reject(new Error("Unable to open browser storage coordination."));
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      if (blocked) database.close();
      else resolve(database);
    };
  });
}

function revisionTransaction(database, mode, revision) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = mode === "readonly"
      ? store.get(RECORD_KEY)
      : store.put(revision, RECORD_KEY);

    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => {
      reject(new Error("Unable to complete browser storage coordination."));
    };
  });
}

function readCollections() {
  return COLLECTION_KEYS.map((key) => window.localStorage.getItem(key));
}

async function fingerprintCollections(collections) {
  return Promise.all(collections.map(async (value) => {
    if (value === null) return null;

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }));
}

function fingerprintsMatch(first, second) {
  return first.length === second.length && first.every((value, index) => value === second[index]);
}

async function readConfirmedCollections(revision) {
  if (revision?.pending) {
    throw new Error("A previous storage change was interrupted. Storage recovery is required.");
  }
  if (revision && (!Number.isSafeInteger(revision.revision) || revision.revision < 0 ||
      !Array.isArray(revision.fingerprints) || revision.fingerprints.length !== COLLECTION_KEYS.length ||
      !revision.fingerprints.every((value) => value === null ||
        (typeof value === "string" && /^[a-f0-9]{64}$/.test(value))))) {
    throw new Error("Browser storage coordination data is invalid.");
  }

  const deadline = Date.now() + WAIT_TIMEOUT;
  do {
    const collections = readCollections();
    const fingerprints = await fingerprintCollections(collections);
    if (!revision || fingerprintsMatch(fingerprints, revision.fingerprints)) {
      return { collections, fingerprints };
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  } while (Date.now() < deadline);

  throw new Error("Browser storage has not synchronized. Reload and try again.");
}

function restoreCollections(collections) {
  COLLECTION_KEYS.forEach((key, index) => {
    const original = collections[index];
    if (window.localStorage.getItem(key) === original) return;

    if (original === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, original);
  });
}

// A provider read must wait for the committed collection fingerprints without
// creating a pending revision or emitting a successful-write notification.
export async function runCoordinatedStorageRead(operation) {
  const database = await openDatabase();
  try {
    const revision = await revisionTransaction(database, "readonly");
    await readConfirmedCollections(revision);
    return operation();
  } finally {
    database.close();
  }
}

// Called only while the existing exclusive workspace/project Web Lock is held.
export async function runCoordinatedStorageMutation(operation) {
  const database = await openDatabase();
  try {
    const previous = await revisionTransaction(database, "readonly");
    const before = await readConfirmedCollections(previous);
    const confirmed = previous ?? { revision: 0, fingerprints: before.fingerprints };

    // Record an in-flight revision before touching localStorage. An interrupted
    // operation must not allow the next tab to blindly overwrite unknown data.
    await revisionTransaction(database, "readwrite", { ...confirmed, pending: true });

    let result;
    let operationError;
    let operationFailed = false;
    try {
      result = await operation();
    } catch (error) {
      operationFailed = true;
      operationError = error;
    }

    try {
      if (operationFailed) restoreCollections(before.collections);
      const fingerprints = await fingerprintCollections(readCollections());
      const next = fingerprintsMatch(before.fingerprints, fingerprints)
        ? confirmed
        : { revision: confirmed.revision + 1, fingerprints };
      await revisionTransaction(database, "readwrite", next);
    } catch {
      try {
        restoreCollections(before.collections);
        const restored = await fingerprintCollections(readCollections());
        if (!fingerprintsMatch(restored, before.fingerprints)) {
          throw new Error("Storage restoration could not be verified.");
        }
        await revisionTransaction(database, "readwrite", confirmed);
      } catch {
        throw new Error("Browser storage coordination failed and restoration could not be confirmed.");
      }
      const error = new Error("Unable to confirm storage changes. The previous data was restored.");
      error.mutationOutcome = "rejected";
      throw error;
    }

    if (operationFailed) {
      if (operationError instanceof Error) operationError.mutationOutcome = "rejected";
      throw operationError;
    }
    return result;
  } finally {
    database.close();
  }
}
