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

const STYLE = `
#living-code-panel{position:fixed;right:12px;bottom:76px;width:min(94vw,380px);max-height:78vh;overflow:auto;z-index:60;color:#f3ead2;
 background:linear-gradient(160deg,#23211d,#171512);border:1px solid #c9a227;border-radius:14px;
 box-shadow:0 18px 50px rgba(0,0,0,.55);padding:14px 16px 12px;font:14px/1.5 system-ui,sans-serif}
#living-code-panel h2{margin:0 0 2px;font-size:17px;letter-spacing:.04em;color:#e8c85a}
#living-code-panel h3{margin:14px 0 4px;font-size:12.5px;letter-spacing:.09em;color:#c9a227;text-transform:uppercase}
#living-code-panel .sub{color:#cfc4a3;font-size:12.5px;margin:0 0 6px}
#living-code-panel .stamp{color:#a99e7d;font-size:11.5px}
#living-code-panel .card{border:1px solid #4a4436;border-radius:10px;padding:8px 10px;margin:6px 0;background:#1d1a14}
#living-code-panel button{background:#262219;color:#f3ead2;border:1px solid #8a7420;border-radius:8px;padding:6px 10px;margin:2px 3px 2px 0;cursor:pointer;font:inherit;font-size:13px}
#living-code-panel button:hover{border-color:#c9a227}
#living-code-panel input{background:#12100c;color:#f3ead2;border:1px solid #4a4436;border-radius:8px;padding:7px 9px;font:inherit;font-size:13px;width:62%}
#living-code-panel .close{position:absolute;top:8px;right:10px;background:none;border:none;color:#cfc4a3;font-size:18px;cursor:pointer}
#living-code-panel ul{margin:4px 0;padding-left:18px}
#living-code-panel .chap{font-size:13px;padding:2px 0;border-bottom:1px solid #2c281c}
`;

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
    if (!document.getElementById('living-code-style')) {
      const st = document.createElement('style'); st.id = 'living-code-style'; st.textContent = STYLE;
      document.head.append(st);
    }
    panel = document.createElement('section');
    panel.id = 'living-code-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'The Living Code — library');
    document.body.append(panel);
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
    if (!r.ok) { out.innerHTML = `<div class="card">${r.reason}</div>`; return; }
    let h = '';
    if (r.chapter) h += `<div class="card"><strong>Chapter ${r.chapter.number} — ${r.chapter.title}</strong><br><span class="sub">The governing chapter for that situation.</span></div>`;
    for (const s of r.sections || []) h += `<div class="card"><strong>§${s.ref} — ${s.title}</strong><br>${s.summary || ''}</div>`;
    out.innerHTML = h || '<div class="card">No verified match yet.</div>';
  }

  function doExplain() {
    const out = panel.querySelector('#lc-explain-out');
    if (!out) return;
    let citation = null;
    try {
      const rec = loadDrivingRecord();
      citation = [...(rec.docket || []), ...(rec.history || [])].find((t) => t.codeSection) || null;
    } catch { citation = null; }
    if (!citation) { out.innerHTML = '<div class="card">No Living Code citation on your record yet — the first Kansas City ticket written under the institution will explain itself here.</div>'; return; }
    const r = library().explainCitation(citation);
    if (!r.ok) { out.innerHTML = `<div class="card">${r.reason}</div>`; return; }
    out.innerHTML = `<div class="card"><strong>${r.line}</strong><br>${r.summary || ''}<br><span class="sub">Source: ${r.source || 'the verified index'} — the law as instituted, not invented.</span></div>`;
  }

  function showChapter(num) {
    const out = panel.querySelector('#lc-chapter-out');
    if (!out) return;
    const c = library().chapter(num);
    if (!c) { out.innerHTML = '<div class="card">That chapter is not in the verified index.</div>'; return; }
    out.innerHTML = `<div class="card"><strong>Chapter ${c.number} — ${c.title}</strong><br><span class="sub">${c.inWorld || ''}</span><br><span class="stamp">${c.source || ''} · ${c.status || ''}</span></div>`;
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
  }

  function open() { ensurePanel(); render(); panel.hidden = false; }
  function close() { if (panel) panel.hidden = true; }
  return { open, close };
}
