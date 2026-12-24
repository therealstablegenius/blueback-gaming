/**
 * App-store edition. The build makes store pages from the same game page by adding <meta name="bb-store">.
 * It stays on for this tab, so walking into another room and back doesn't switch editions.
 * What changes: no real storefronts, no YouTube songs, and no doors into the casino. Everything else is the same game.
 */
const has = typeof document !== 'undefined' && typeof document.querySelector === 'function';
const meta = has ? document.querySelector('meta[name="bb-store"]') : null;
let kept = false;
try { if (meta) sessionStorage.setItem('bb-store', '1'); kept = has && sessionStorage.getItem('bb-store') === '1'; } catch { /* private mode: this page only */ }
export const STORE = !!meta || kept;
export const STORE_CITY = meta?.content || null;
