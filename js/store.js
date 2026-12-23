// localStorage, namespaced because every github.io project of a user shares one origin.
const key = (name) => `2pgames.${name}`;

export function load(name, fallback) {
  try {
    const raw = localStorage.getItem(key(name));
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(name, value) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
  } catch { /* storage full or blocked: play on without saving */ }
}
