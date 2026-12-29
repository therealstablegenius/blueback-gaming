/**
 * KC-3D LAW ENFORCEMENT ENGINE — THE OVERLAYS, as vanilla DOM.
 * Howard's kit ships these as React (src/ui/EnforcementOverlays.jsx +
 * src/ui/MemberRecordDrawer.jsx, updated drawer 2026-12-28 12:13 CST); KC-3D is
 * vanilla JS, so this is the same structure and content built with DOM calls —
 * [BUILD-COMPLETED] adaptation of delivery only. Classes are his enforcement.css:
 * .hud-jurisdiction-banner, .officer-panel, .court-drawer, .docket-row, .voice-line.
 *
 *   JurisdictionHudBanner — the engine's bannerText, shown on jurisdiction change.
 *   OfficerPanel          — the citation: department header, the officer's voice
 *                           line, Type / Violation / Fine (play credits) / Points /
 *                           Law Ref (through the link guard) / Court due; Close and
 *                           Open Court actions.
 *   MemberRecordDrawer    — ONE drawer, three tabs (tab persisted in localStorage
 *                           'living_city_drawer_tab_v1'): MEMBERS (the members /
 *                           premium feature set fed in by the page), RECORD
 *                           (history with the jurisdiction filter), COURT (the
 *                           docket: Pay Now / Plead Guilty (−20%) / Contest).
 */
import { resolveLawLink } from './kc-law-link-guard.js';

const TAB_STORAGE_KEY = 'living_city_drawer_tab_v1';
const SIM_NOTICE = 'SIM — Fictional game exercise. No real police or court action.';
const VALID_TABS = ['MEMBERS', 'RECORD', 'COURT'];
const JURISDICTION_FILTERS = [
  { id: 'ALL', label: 'All Jurisdictions' },
  { id: 'kansas_city', label: 'Kansas City' },
  { id: 'st_louis', label: 'St. Louis' },
  { id: 'chicago', label: 'Chicago' },
  { id: 'oklahoma_city', label: 'Oklahoma City' },
  { id: 'tulsa', label: 'Tulsa' },
  { id: 'corridor_hp', label: 'Highway Patrol' }
];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const courtWhen = (ms) => new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export class EnforcementUI {
  /** hooks: { onCitationClosed(), onOpenCourt(), onPay(id), onCourtAction(id, plea) } */
  constructor(hooks = {}) {
    this.hooks = hooks;
    this.banner = el('div', 'hud-jurisdiction-banner'); this.banner.hidden = true;
    this.pullover = el('div', 'hud-jurisdiction-banner pullover'); this.pullover.hidden = true;
    this.officerDlg = el('dialog', 'officer-panel'); this.officerDlg.id = 'officer-panel';
    this.drawerDlg = el('dialog', 'court-drawer'); this.drawerDlg.id = 'member-record-drawer';
    this.officerDlg.setAttribute('aria-label', 'Simulated officer encounter');
    this.drawerDlg.setAttribute('aria-label', 'Members and simulated driving record');
    document.body.append(this.banner, this.pullover, this.officerDlg, this.drawerDlg);
    this.bannerTimer = 0;
    this.tab = (() => { try { const s = localStorage.getItem(TAB_STORAGE_KEY); return VALID_TABS.includes(s) ? s : 'MEMBERS'; } catch { return 'MEMBERS'; } })();
    this.jurisdictionFilter = 'ALL';
    this.officerDlg.addEventListener('close', () => this.hooks.onCitationClosed?.());
    this.drawerDlg.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) { this.tab = tabBtn.dataset.tab; try { localStorage.setItem(TAB_STORAGE_KEY, this.tab); } catch { /* private mode */ } this.renderDrawer(); return; }
      if (e.target.closest('[data-close-drawer]')) { this.drawerDlg.close(); return; }
      const act = e.target.closest('[data-act]');
      if (act) {
        const id = act.dataset.id;
        if (act.dataset.act === 'pay') this.hooks.onPay?.(id);
        else this.hooks.onCourtAction?.(id, act.dataset.act);
      }
    });
    this.drawerDlg.addEventListener('change', (e) => {
      if (e.target.matches('[data-jurisdiction-filter]')) { this.jurisdictionFilter = e.target.value; this.renderDrawer(); }
    });
  }

  showBanner(text) {
    this.banner.textContent = `SIM — ${text}`; this.banner.hidden = false;
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => { this.banner.hidden = true; }, 4500);
  }

  showPullOver(officer) {
    this.pullover.textContent = `SIM — PULL OVER — ${officer.department} · ${officer.name}, Badge ${officer.badge}`;
    this.pullover.hidden = false;
  }
  hidePullOver() { this.pullover.hidden = true; }

  /** The Officer Pull-Over Panel for one citation — Howard's patched component
   *  (drop 5): header with officer + badge, the TACTICAL COMMS STRIP above the
   *  citation fields, doctrine badges conditional on the support attributes. */
  showCitation(citation, support) {
    const d = this.officerDlg; d.replaceChildren();
    const tactical = support || citation.support || null;
    const header = el('header');
    const strong = el('strong', null, `SIM — ${citation.department}`);
    header.append(strong, document.createTextNode(` — ${citation.officer.name} (#${citation.officer.badge})`));
    d.append(header, el('p', null, SIM_NOTICE));
    if (tactical) {
      const strip = el('div', 'tactical-strip'); strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Tactical Comms and Doctrine');
      const badge = (text, cls) => strip.append(el('span', cls, text));
      badge(tactical.callsign, 'tactical-badge');
      badge(tactical.netChannel, 'tactical-badge');
      badge(tactical.telemetryLock, 'tactical-badge');
      badge(tactical.tier, 'tactical-badge tier');
      if (!tactical.kineticActionsEnabled) badge('NON-KINETIC', 'tactical-badge safe');
      if (tactical.yieldTerminationGuarantee) badge('STOP ENDS PURSUIT', 'tactical-badge safe');
      if (tactical.creditSettlementOnly) badge('CREDITS ONLY', 'tactical-badge');
      d.append(strip);
    }
    d.append(el('p', 'voice-line', `“${citation.voiceLine}”`));
    const dl = el('dl');
    const row = (k, v) => { const wrap = el('div'); wrap.append(el('dt', null, k)); const dd = el('dd'); if (v instanceof Node) dd.append(v); else dd.textContent = v; wrap.append(dd); dl.append(wrap); };
    row('Type', citation.type);
    row('Violation', citation.violation);
    row('Fine', `${citation.fine} play credits`);
    row('Points', String(citation.points));
    const link = citation.lawLink || resolveLawLink(null);
    if (link.clickable) { const a = el('a', null, link.label); a.href = link.href; a.target = '_blank'; a.rel = 'noreferrer'; row('Law Ref', a); }
    else { const s = el('span', null, `${link.label} (Link Guarded)`); s.title = link.notice || ''; row('Law Ref', s); }
    d.append(dl);
    const actions = el('div', 'actions');
    if (citation.type === 'TICKET') {
      const court = el('button', null, 'Open Court Docket'); court.type = 'button';
      court.addEventListener('click', () => { d.close(); this.hooks.onOpenCourt?.(); });
      actions.append(court);
    }
    const ack = el('button', null, 'Acknowledge'); ack.type = 'button';
    ack.addEventListener('click', () => d.close());
    actions.append(ack);
    d.append(actions);
    if (!d.open) d.showModal();
  }

  /** Open the combined drawer on a record + members set (re-rendered in place after actions). */
  openDrawer(record, members) {
    this.record = record; this.members = members || [];
    this.renderDrawer();
    if (!this.drawerDlg.open) this.drawerDlg.showModal();
  }
  refreshDrawer(record, members) {
    this.record = record; if (members) this.members = members;
    if (this.drawerDlg.open) this.renderDrawer();
  }

  renderDrawer() {
    const record = this.record || { warnings: 0, tickets: 0, points: 0, totalFinesPaid: 0, history: [], docket: [] };
    const members = this.members || [];
    const d = this.drawerDlg; d.replaceChildren();
    const tabs = el('div', 'actions'); tabs.setAttribute('role', 'tablist');
    const tabBtn = (id, label) => { const b = el('button', null, label); b.type = 'button'; b.dataset.tab = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(this.tab === id)); return b; };
    tabs.append(tabBtn('MEMBERS', `MEMBERS (${members.length})`), tabBtn('RECORD', `SIM RECORD (${record.points} pts)`), tabBtn('COURT', `SIM COURT (${record.docket.length})`));
    const close = el('button', null, 'Close'); close.type = 'button'; close.dataset.closeDrawer = '1';
    tabs.append(close);
    d.append(tabs);

    if (this.tab === 'MEMBERS') {
      const p = el('div', 'tab-panel');
      p.append(el('h4', null, 'Members'));
      if (!members.length) p.append(el('p', null, 'No active members loaded.'));
      for (const m of members) {
        const r = el('div', 'docket-row');
        r.append(el('strong', null, m.name), el('span', null, m.role || m.status || 'Active'));
        p.append(r);
      }
      d.append(p);
    }

    if (this.tab === 'RECORD') {
      const p = el('div', 'tab-panel');
      const head = el('div', 'actions'); head.style.marginBottom = '10px';
      const h = el('h4', null, 'SIM Driving Record History'); h.style.margin = '0';
      const label = el('label');
      const sr = el('span', 'sr-only', 'Filter by jurisdiction');
      const sel = el('select'); sel.dataset.jurisdictionFilter = '1'; sel.setAttribute('aria-label', 'Filter citations by jurisdiction');
      for (const j of JURISDICTION_FILTERS) { const o = el('option', null, j.label); o.value = j.id; if (j.id === this.jurisdictionFilter) o.selected = true; sel.append(o); }
      label.append(sr, sel); head.append(h, label); p.append(head, el('p', null, SIM_NOTICE));
      p.append(el('p', null, `Warnings: ${record.warnings} · Tickets: ${record.tickets} · Points: ${record.points} · Paid: ${record.totalFinesPaid} cr`));
      const filtered = this.jurisdictionFilter === 'ALL' ? record.history : record.history.filter((i) => i.jurisdictionId === this.jurisdictionFilter);
      if (!filtered.length) p.append(el('p', null, this.jurisdictionFilter === 'ALL' ? 'No closed warnings or settled citations yet.' : 'No citations recorded for this jurisdiction.'));
      for (const item of filtered) {
        const r = el('div', 'docket-row');
        const left = el('div'); left.append(el('strong', null, item.id), document.createTextNode(` — ${item.department} (${item.violation})`));
        if (item.support) left.append(el('br'), document.createTextNode(`${item.support.callsign} · ${item.support.tier}`));
        r.append(left, el('span', null, `${item.status} · ${item.fine} cr`));
        p.append(r);
      }
      d.append(p);
    }

    if (this.tab === 'COURT') {
      const p = el('div', 'tab-panel');
      p.append(el('h4', null, 'SIM Court — Open Docket'), el('p', null, SIM_NOTICE));
      p.append(el('p', null, `Warnings: ${record.warnings} · Tickets: ${record.tickets} · Points: ${record.points} · Paid: ${record.totalFinesPaid} cr`));
      if (!record.docket.length) p.append(el('p', null, 'No open citations. The docket is clear.'));
      for (const t of record.docket) {
        const r = el('div', 'docket-row');
        const left = el('div');
        left.append(el('strong', null, t.id), document.createTextNode(` — ${t.violation} · ${t.department}`));
        left.append(el('br'), document.createTextNode(`Court due ${t.courtDueAt ? courtWhen(t.courtDueAt) : '—'} · ${t.points} pts${t.fleeEscalated ? ' · flee-escalated' : ''}`));
        if (t.support) left.append(el('br'), document.createTextNode(`${t.support.callsign} · ${t.support.tier} · ${t.support.netChannel}`));
        const right = el('div', 'actions');
        const mk = (act, label) => { const b = el('button', null, label); b.type = 'button'; b.dataset.act = act; b.dataset.id = t.id; return b; };
        right.append(el('span', null, `${t.fine} cr`), mk('pay', 'Pay Now'), mk('guilty', 'Plead Guilty (−20%)'), mk('contest', 'Contest in Court'));
        r.append(left, right);
        p.append(r);
      }
      d.append(p);
    }
  }
}
