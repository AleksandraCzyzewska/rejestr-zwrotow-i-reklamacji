// Browser storage health: persistence (navigator.storage.persist) and free space.

export async function getStorageInfo() {
  const info = { supported: Boolean(globalThis.navigator?.storage), persisted: null, usage: null, quota: null };
  try {
    if (navigator.storage?.persisted) info.persisted = await navigator.storage.persisted();
  } catch {
    /* unknown */
  }
  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      info.usage = estimate.usage ?? null;
      info.quota = estimate.quota ?? null;
    }
  } catch {
    /* unknown */
  }
  return info;
}

// Resolves to true when the browser granted persistent storage.
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* refused */
  }
  return false;
}

const LOW_SPACE_BYTES = 50 * 1024 * 1024;

// Less than 50 MB left, or more than 90% of the quota used.
export function isLowOnSpace({ usage, quota }) {
  if (!Number.isFinite(usage) || !Number.isFinite(quota) || quota <= 0) return false;
  return quota - usage < LOW_SPACE_BYTES || usage / quota > 0.9;
}

export function sessionGet(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function sessionSet(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* storage unavailable: ignore */
  }
}
