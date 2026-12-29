const DATABASE = "sthapna-notification-preferences";
const STORE = "read";
const eventKinds = new Set(["assignment", "deadline", "reminder", "submitted", "reviewed", "announcement"]);

function validId(value) {
  if (typeof value !== "string" || value.length > 1024) return false;
  try {
    const parts = JSON.parse(value);
    return Array.isArray(parts) && parts.length === 4 && eventKinds.has(parts[1]) &&
      parts.every((part) => typeof part === "string" && part.length > 0);
  } catch {
    return false;
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Notification preferences are blocked."));
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close();
      else resolve(db);
    };
  });
}

async function transaction(userId, additions) {
  if (typeof userId !== "string" || !userId) throw new Error("Notification account is unavailable.");
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, additions ? "readwrite" : "readonly");
      const store = tx.objectStore(STORE);
      const request = store.get(userId);
      let ids;
      tx.oncomplete = () => resolve(ids);
      tx.onabort = () => reject(tx.error ?? new Error("Notification preferences could not be confirmed."));
      request.onsuccess = () => {
        const values = request.result === undefined ? [] : request.result;
        if (!Array.isArray(values) || !values.every(validId)) {
          tx.abort();
          return;
        }
        ids = new Set(values);
        if (additions?.length) {
          additions.forEach((id) => ids.add(id));
          store.put([...ids], userId);
        }
      };
    });
  } finally {
    db.close();
  }
}

export function readNotificationState(userId) {
  return transaction(userId);
}

export async function markNotificationsRead(userId, ids) {
  if (!ids.every(validId)) throw new Error("Invalid notification reference.");
  await transaction(userId, ids);
}
