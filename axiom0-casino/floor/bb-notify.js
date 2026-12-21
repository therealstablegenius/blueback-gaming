/**
 * MEMBER ALERTS — when a Blueback member logs in, Ezmerelda tells them what's waiting at their estates:
 * the morning or evening animal check, corn ready to harvest, the next leg of the Ledger Run.
 * Shown on a card on the page, and as a system notification when the member has allowed alerts
 * (🔔 on the card asks the browser). Members only (guests see nothing); once per half-day per device.
 * Nothing is sent to a server — it reads the save on this device.
 */
import { farmAlerts, farmHalf } from './estate-farm.js';
import { ESTATES } from './estates-data.js';
import { LEDGER_RUN, runOf } from './estate-story.js';

const SAVE_KEY = 'bb-truth-ave-v1', SEEN = 'bb-notify-seen';
const NAMES = Object.fromEntries(ESTATES.map((e) => [e.id, e.estate]));

export async function member() {
  try { const r = await fetch('/casino/me', { credentials: 'include' }); if (!r.ok) return null; const j = await r.json(); const u = j && (j.user || j); return u && u.username && !String(u.username).startsWith('guest-') ? u.username : null; } catch { return null; }
}
/** The alerts for this device's save (pure, for tests and the card). */
export function alertsFor(save, now = Date.now()) {
  const owned = Array.isArray(save.estates) ? save.estates.filter((id) => NAMES[id]) : [];
  const out = farmAlerts(save, owned, NAMES, now);
  const run = runOf(save); if (run.leg > 0) out.push({ estate: LEDGER_RUN[run.leg].from, kind: 'story', text: `The Ledger Run: ${LEDGER_RUN[run.leg].title} is waiting at ${NAMES[LEDGER_RUN[run.leg].from]}.` });
  return out;
}
async function systemNotify(title, body) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try { const reg = await navigator.serviceWorker?.getRegistration?.('/'); if (reg) { await reg.showNotification(title, { body, icon: '/icon-192.png', tag: 'bb-farm', data: { url: '/estates' } }); return true; } } catch { /* fall through */ }
  try { const n = new Notification(title, { body, icon: '/icon-192.png', tag: 'bb-farm' }); n.onclick = () => { window.focus(); location.href = '/estates'; }; return true; } catch { return false; }
}
function card(name, alerts) {
  if (!document.querySelector('link[data-bbn]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/casino-floor/bb-notify.css'; l.dataset.bbn = '1'; document.head.append(l); }
  const c = document.createElement('div'); c.className = 'bb-notify'; c.setAttribute('role', 'status'); c.dataset.real = '';
  const h = document.createElement('b'); h.textContent = `Welcome back, ${name}. From Ezmerelda:`; c.append(h);
  const ul = document.createElement('ul'); for (const a of alerts) { const li = document.createElement('li'); li.textContent = a.text; ul.append(li); } c.append(ul);
  const row = document.createElement('div'); row.className = 'bbn-row';
  const go = document.createElement('a'); go.href = '/estates'; go.className = 'bbn-btn gold'; go.textContent = 'Go to my estates ▸'; row.append(go);
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    const bell = document.createElement('button'); bell.type = 'button'; bell.className = 'bbn-btn'; bell.textContent = '🔔 Alert me on this device';
    bell.addEventListener('click', async () => { try { const p = await Notification.requestPermission(); bell.textContent = p === 'granted' ? '🔔 Alerts on' : 'Alerts off'; if (p === 'granted') systemNotify('Blueback Estates', alerts.map((a) => a.text).join('\n')); } catch { /* */ } bell.disabled = true; });
    row.append(bell);
  }
  const x = document.createElement('button'); x.type = 'button'; x.className = 'bbn-btn'; x.textContent = 'Later'; x.addEventListener('click', () => c.remove()); row.append(x);
  c.append(row); document.body.append(c);
  return c;
}
/** Run on page load: member → alerts → card + system notification (once per half-day). */
export async function notifyOnLogin({ here = '' } = {}) {
  const name = await member(); if (!name) return null;
  let save = {}; try { save = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { /* */ }
  const alerts = alertsFor(save); if (!alerts.length) return [];
  const key = `${name}:${farmHalf().key}`; let seen = ''; try { seen = localStorage.getItem(SEEN) || ''; } catch { /* */ }
  if (seen === key) return alerts;
  try { localStorage.setItem(SEEN, key); } catch { /* */ }
  if (here !== 'estates') card(name, alerts);
  systemNotify(`Blueback · ${farmHalf().label.toLowerCase()}`, alerts.map((a) => a.text).join('\n'));
  return alerts;
}
if (typeof window !== 'undefined' && !window.__bbNotifyManual) notifyOnLogin({ here: location.pathname.includes('estates') ? 'estates' : '' });
