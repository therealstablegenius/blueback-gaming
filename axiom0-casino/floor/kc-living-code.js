// kc-living-code.js — The Living Code library panel (connection pass piece 6, 2026-12-29).
//
// The member-facing door for The Living Code: the Code of Ordinances of
// Kansas City, Missouri, instituted as the Living City's governing law
// (Howard, 2026-12-29). The data and the law live in kcmo-code-library.js /
// kcmo-code-index.js / kc-law-citations.js (the staged institution build,
// 22/22 tests); this module is only the reading room — charcoal, gold and
// ivory to match the member area, the seal's own palette. Beta-open like
// every member feature: identity-aware in shape, open to all in fact.
//
// Host hooks (from kc-3d.js): { member() -> {displayName, tier} | null }.

import { createCodeLibrary } from './kcmo-code-library.js';
import { loadDrivingRecord } from './kc-law-enforcement-engine.js';

// WHY NO STYLESHEET (diagnosis-led fix, 2027-01-01 — the third module
// with the docks' Layer-1 disease): this panel's first builds carried
// their CSS in a JS-created <style> element (id 'living-code-style'),
// and in the live page that sheet NEVER APPLIED. The kc-3d.html
// Content Security Policy is `style-src 'self' 'sha256-…'`: the single
// whitelisted hash (sha256-6NUMnVytM29hwON6F4ijaSpYltNC8eOm/kE7b/iSsoU=)
// is kc-marinas-desk.js's style block, while this panel's sheet hashed
// to sha256-HrgjgPf80RGE9lNBB0B1Cu5LjJG6+V0wo5gYB32DjQA= — a <style>
// element whose text does not hash to a whitelisted value is discarded
// whole by the browser, leaving the panel in UA styling plus whatever
// kc-3d.css's bare rules reach (its `* { margin: 0 }` and the bare
// `button` rule). Every rule from the old sheet is therefore painted
// through the CSSOM (el.style.<prop> = …), which style-src does not
// govern. The panel's content is rendered as innerHTML strings, so
// painting runs over the parsed subtree after every render: the panel
// itself in ensurePanel(), and every descendant via paintTree() after
// each innerHTML assignment. The sheet's one pseudo-class
// (button:hover) is carried as delegated mouseover/mouseout
// listeners. setAttribute('style', …) is never used (that path IS
// treated as an inline style attribute and would be blocked the same
// way). Geometry is unchanged from the sheet's design: a fixed
// reading card at the lower right of the city view.

/** Set styles through the CSSOM, one property at a time. */
function paint(el, props) {
  for (const k of Object.keys(props)) el.style[k] = props[k];
}

const PANEL_PAINT = {
  position: 'fixed', right: '12px', bottom: '76px',
  width: 'min(94vw,380px)', maxHeight: '78vh', overflow: 'auto', zIndex: '60',
  color: '#f3ead2',
  background: 'linear-gradient(160deg,#23211d,#171512)',
  border: '1px solid #c9a227', borderRadius: '14px',
  boxShadow: '0 18px 50px rgba(0,0,0,.55)',
  padding: '14px 16px 12px', font: '14px/1.5 system-ui,sans-serif',
};

/** One element of the panel's rendered content, per the old sheet. */
function paintContentEl(el) {
  const tag = el.tagName;
  const cls = el.classList;
  if (tag === 'H2') paint(el, { margin: '0 0 2px', fontSize: '17px', letterSpacing: '.04em', color: '#e8c85a' });
  if (tag === 'H3') paint(el, { margin: '14px 0 4px', fontSize: '12.5px', letterSpacing: '.09em', color: '#c9a227', textTransform: 'uppercase' });
  if (tag === 'UL') paint(el, { margin: '4px 0', paddingLeft: '18px' });
  if (tag === 'INPUT') paint(el, { background: '#12100c', color: '#f3ead2', border: '1px solid #4a4436', borderRadius: '8px', padding: '7px 9px', font: 'inherit', fontSize: '13px', width: '62%' });
  if (tag === 'BUTTON') paint(el, { background: '#262219', color: '#f3ead2', border: '1px solid #8a7420', borderRadius: '8px', padding: '6px 10px', margin: '2px 3px 2px 0', cursor: 'pointer', font: 'inherit', fontSize: '13px' });
  if (cls && cls.contains('sub')) paint(el, { color: '#cfc4a3', fontSize: '12.5px', margin: '0 0 6px' });
  if (cls && cls.contains('stamp')) paint(el, { color: '#a99e7d', fontSize: '11.5px' });
  if (cls && cls.contains('card')) paint(el, { border: '1px solid #4a4436', borderRadius: '10px', padding: '8px 10px', margin: '6px 0', background: '#1d1a14' });
  if (cls && cls.contains('chap')) paint(el, { fontSize: '13px', padding: '2px 0', borderBottom: '1px solid #2c281c' });
  // .close paints AFTER the generic button rule, exactly as the sheet
  // ordered it — its declarations won there, and inline they win by
  // being applied last.
  if (cls && cls.contains('close')) paint(el, { position: 'absolute', top: '8px', right: '10px', background: 'none', border: 'none', color: '#cfc4a3', fontSize: '18px', cursor: 'pointer' });
}

/** Paint a whole rendered subtree (the panel's innerHTML output). */
function paintTree(root) {
  if (!root) return;
  paintContentEl(root);
  for (const el of root.querySelectorAll('*')) paintContentEl(el);
}

function isoWeek(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
}

export function createLivingCodePanel(host = {}) {
  let panel = null, lib = null;

  function library() {
    let member = null;
    try { member = host.member ? host.member() : null; } catch { member = null; }
    lib = createCodeLibrary({ member });
    return lib;
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('section');
    panel.id = 'living-code-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'The Living Code — library');
    paint(panel, PANEL_PAINT);
    document.body.append(panel);
    // The old sheet's `button:hover { border-color: #c9a227 }`,
    // carried as delegation — pseudo-classes are the other thing the
    // CSSOM cannot express.
    panel.addEventListener('mouseover', (ev) => {
      const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (b && panel.contains(b)) b.style.borderColor = '#c9a227';
    });
    panel.addEventListener('mouseout', (ev) => {
      const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (b && panel.contains(b)) b.style.borderColor = '';
    });
    panel.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-lc-close]')) { panel.hidden = true; return; }
      if (ev.target.closest('[data-lc-lookup]')) { doLookup(); return; }
      if (ev.target.closest('[data-lc-explain]')) { doExplain(); return; }
      const ch = ev.target.closest('[data-lc-chapter]');
      if (ch) showChapter(ch.getAttribute('data-lc-chapter'));
    });
    panel.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && ev.target && ev.target.id === 'lc-q') { ev.preventDefault(); doLookup(); }
    });
    return panel;
  }

  function doLookup() {
    const q = panel.querySelector('#lc-q');
    const out = panel.querySelector('#lc-lookup-out');
    if (!q || !out) return;
    const r = library().lookupSituation(q.value);
    if (!r.ok) { out.innerHTML = `<div class="card">${r.reason}</div>`; paintTree(out); return; }
    let h = '';
    if (r.chapter) h += `<div class="card"><strong>Chapter ${r.chapter.number} — ${r.chapter.title}</strong><br><span class="sub">The governing chapter for that situation.</span></div>`;
    for (const s of r.sections || []) h += `<div class="card"><strong>§${s.ref} — ${s.title}</strong><br>${s.summary || ''}</div>`;
    out.innerHTML = h || '<div class="card">No verified match yet.</div>';
    paintTree(out);
  }

  function doExplain() {
    const out = panel.querySelector('#lc-explain-out');
    if (!out) return;
    let citation = null;
    try {
      const rec = loadDrivingRecord();
      citation = [...(rec.docket || []), ...(rec.history || [])].find((t) => t.codeSection) || null;
    } catch { citation = null; }
    if (!citation) { out.innerHTML = '<div class="card">No Living Code citation on your record yet — the first Kansas City ticket written under the institution will explain itself here.</div>'; paintTree(out); return; }
    const r = library().explainCitation(citation);
    if (!r.ok) { out.innerHTML = `<div class="card">${r.reason}</div>`; paintTree(out); return; }
    out.innerHTML = `<div class="card"><strong>${r.line}</strong><br>${r.summary || ''}<br><span class="sub">Source: ${r.source || 'the verified index'} — the law as instituted, not invented.</span></div>`;
    paintTree(out);
  }

  function showChapter(num) {
    const out = panel.querySelector('#lc-chapter-out');
    if (!out) return;
    const c = library().chapter(num);
    if (!c) { out.innerHTML = '<div class="card">That chapter is not in the verified index.</div>'; paintTree(out); return; }
    out.innerHTML = `<div class="card"><strong>Chapter ${c.number} — ${c.title}</strong><br><span class="sub">${c.inWorld || ''}</span><br><span class="stamp">${c.source || ''} · ${c.status || ''}</span></div>`;
    paintTree(out);
    out.scrollIntoView({ block: 'nearest' });
  }

  function render() {
    const L = library();
    const wk = L.knowYourCode(isoWeek(new Date()));
    const chapters = L.chapters();
    panel.innerHTML =
      `<button type="button" class="close" data-lc-close aria-label="Close">×</button>` +
      `<h2>The Living Code</h2>` +
      `<p class="sub">The Code of Ordinances of Kansas City, Missouri — instituted as the governing law of the Living City. Read it at the Clerk's counter; it is also the law your citations are written under.</p>` +
      `<p class="stamp">${L.versionStamp}</p>` +
      `<h3>Know Your Code — week ${wk.week}</h3>` +
      `<div class="card"><strong>${wk.headline}</strong><br>${wk.plain}<br><span class="sub">${wk.legalTitle || ('§' + wk.ref)}${wk.legal ? ' — ' + wk.legal : ''} · ${wk.source || ''}</span></div>` +
      `<h3>Look up a situation</h3>` +
      `<input id="lc-q" type="text" placeholder="speeding, noise, yard, sign, dog…"> <button type="button" data-lc-lookup>Look it up</button>` +
      `<div id="lc-lookup-out"></div>` +
      `<h3>Your citations, explained</h3>` +
      `<button type="button" data-lc-explain>Explain my last Living Code citation</button>` +
      `<div id="lc-explain-out"></div>` +
      `<h3>The Citizen's Copy — your rights</h3>` +
      `<div class="card"><ul>${L.citizensCopy().map((c) => `<li><strong>${c.right}</strong><br><span class="sub">${c.basis}</span></li>`).join('')}</ul></div>` +
      `<h3>Browse the chapters</h3>` +
      `<div>${chapters.map((c) => `<div class="chap"><button type="button" data-lc-chapter="${c.number}">Ch. ${c.number}</button> ${c.title}</div>`).join('')}</div>` +
      `<div id="lc-chapter-out"></div>`;
    paintTree(panel);
  }

  function open() { ensurePanel(); render(); panel.hidden = false; }
  function close() { if (panel) panel.hidden = true; }
  return { open, close };
}
