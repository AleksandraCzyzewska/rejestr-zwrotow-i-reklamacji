// List filter state per register, kept while the page stays open.
// Lets the dashboard open a list with a preset filter (e.g. only overdue cases).
import { defaultFilters } from './filters.js';

const store = new Map();

export function getFilters(registerKey) {
  return { ...defaultFilters(), ...(store.get(registerKey) ?? {}) };
}

export function setFilters(registerKey, filters) {
  store.set(registerKey, { ...filters });
}

// Replaces the filters with defaults plus `patch` (sorting is reset too).
export function presetFilters(registerKey, patch = {}) {
  store.set(registerKey, { ...defaultFilters(), ...patch });
}
