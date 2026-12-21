// Shows this device's runner ID so a player can quote it in a deletion request. Read-only; nothing is sent.
const out = document.querySelector('[data-runner]');
let id = '';
try { const s = JSON.parse(localStorage.getItem('bb-truth-ave-v1') || '{}'); id = (out.dataset.runner === 'arena' ? s.arena && s.arena.rid : s.rid) || ''; } catch { /* storage unavailable */ }
out.textContent = /^[a-f0-9]{24}$/.test(id) ? id : 'none saved on this device';
