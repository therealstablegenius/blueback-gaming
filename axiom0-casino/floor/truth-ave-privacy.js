// Shows this device's Truth Ave runner ID so a player can quote it in a deletion request. Read-only; nothing is sent.
const out = document.getElementById('runner-id');
let rid = '';
try { rid = JSON.parse(localStorage.getItem('bb-truth-ave-v1') || '{}').rid || ''; } catch { /* storage unavailable */ }
out.textContent = /^[a-f0-9]{24}$/.test(rid) ? rid : 'none saved on this device';
