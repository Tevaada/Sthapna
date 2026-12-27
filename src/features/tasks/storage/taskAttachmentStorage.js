const DATABASE_NAME = "sthapna-task-attachments";
const DATABASE_VERSION = 1;
const STORE_NAME = "attachments";

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Attachment storage is unavailable."));
      return;
    }

    const request = indexedDB.open(
      DATABASE_NAME,
      DATABASE_VERSION
    );

    let blocked = false;

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
      }
    };

    request.onblocked = () => {
      blocked = true;
      reject(new Error("Attachment storage is blocked."));
    };

    request.onerror = () => {
      reject(new Error("Unable to open attachment storage."));
    };

    request.onsuccess = () => {
      const database = request.result;

      database.onversionchange = () => database.close();

      if (blocked) {
        database.close();
        return;
      }

      resolve(database);
    };
  });
}

async function runTransaction(mode, operation) {
  const database = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        mode
      );

      const store = transaction.objectStore(STORE_NAME);

      let result;

      transaction.oncomplete = () => {
        resolve(result?.result);
      };

      transaction.onabort = () => {
        reject(
          transaction.error ??
          new Error("Attachment storage operation failed.")
        );
      };

      try {
        result = operation(store);
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  } finally {
    database.close();
  }
}

// Save all files in one IndexedDB transaction.

export async function saveTaskAttachments(records) {
  if (records.length === 0) return;

  await runTransaction("readwrite", (store) => {
    for (const record of records) {
      store.add(record);
    }
  });
}

// Retrieve one attachment.

export async function getStoredTaskAttachment(id) {
  const record = await runTransaction(
    "readonly",
    (store) => store.get(id)
  );

  return record ?? null;
}

// Retrieve attachment IDs without loading file contents.

export async function getStoredTaskAttachmentIds() {
  return runTransaction(
    "readonly",
    (store) => store.getAllKeys()
  );
}

// Delete selected attachment records.

export async function deleteStoredTaskAttachments(ids) {
  if (ids.length === 0) return;

  await runTransaction("readwrite", (store) => {
    for (const id of ids) {
      store.delete(id);
    }
  });
}