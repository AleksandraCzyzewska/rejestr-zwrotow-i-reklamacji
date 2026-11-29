// Thin promise wrapper over IndexedDB: open, migrations, transactions.
import { DB_NAME } from './models.js';
import { T } from './strings.js';

// Turns a storage-full error into a message the user can act on.
function friendlyError(err) {
  if (err && err.name === 'QuotaExceededError') {
    const friendly = new Error(T.storage.quotaExceeded);
    friendly.code = 'QUOTA';
    return friendly;
  }
  return err;
}

const DB_VERSION = 1;
let dbPromise = null;

export function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB niedostępne'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      migrate(db, event.oldVersion);
    };
    request.onsuccess = () => {
      const db = request.result;
      // Another tab upgrading the schema: close so it is not blocked.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Baza danych jest zablokowana przez inną kartę'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

// Add one `if (oldVersion < N)` block per schema version. Never edit old blocks.
function migrate(db, oldVersion) {
  if (oldVersion < 1) {
    const cases = db.createObjectStore('cases', { keyPath: 'id' });
    cases.createIndex('register', 'register');
    cases.createIndex('status', 'status');
    cases.createIndex('reportedAt', 'reportedAt');
    cases.createIndex('number', 'number', { unique: true });
    cases.createIndex('sku', 'product.sku');
    cases.createIndex('orderNumber', 'orderNumber');

    const photos = db.createObjectStore('photos', { keyPath: 'id' });
    photos.createIndex('caseId', 'caseId');

    db.createObjectStore('settings', { keyPath: 'id' });
    db.createObjectStore('counters', { keyPath: 'key' });
  }
}

export function reqP(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Runs `work(transaction)` and resolves with its result once the
// transaction has committed. Inside `work` await only IndexedDB requests.
export async function runTx(storeNames, mode, work) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(friendlyError(tx.error));
    tx.onabort = () => reject(friendlyError(tx.error || new Error('Transakcja została przerwana')));
    Promise.resolve()
      .then(() => work(tx))
      .then((value) => {
        result = value;
      })
      .catch((err) => {
        try {
          tx.abort();
        } catch {
          /* already finished */
        }
        reject(friendlyError(err));
      });
  });
}
