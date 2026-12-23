// IN THE MARGIN — localStorage save.
const KEY = "inTheMargin.save.v1";

export function defaultSave() {
  return { climbed: [], ledger: null, muted: false };
}

export function loadSave(storage) {
  try {
    const raw = (storage || localStorage).getItem(KEY);
    if (!raw) return defaultSave();
    const s = JSON.parse(raw);
    return {
      climbed: Array.isArray(s.climbed) ? s.climbed.filter(n => Number.isInteger(n)) : [],
      ledger: s.ledger && typeof s.ledger.name === "string" ? s.ledger : null,
      muted: !!s.muted,
    };
  } catch { return defaultSave(); }
}

export function storeSave(save, storage) {
  try { (storage || localStorage).setItem(KEY, JSON.stringify(save)); } catch {}
  return save;
}

export function markClimbed(save, n) {
  if (!save.climbed.includes(n)) save.climbed.push(n);
  save.climbed.sort((a, b) => a - b);
  return save;
}
