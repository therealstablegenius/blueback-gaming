/**
 * BLUEBACK PHONE SCREEN — on a phone, only the controller stays on the glass.
 * Every read-out (map, tasks, health, Ezmerelda, music…) moves into one drawer behind the ☰ button. Pull one up and it
 * stays until you put it away, so you can fly with the gauges or run with the map. Short messages share one strip at the
 * top, so they never cover the controls or each other. Computers, tablets and consoles are untouched.
 * Howard, 2026-12-21: "everything needs to move except the controller, and any other screens can be pulled up when needed."
 */
// live: selectors that mean "you are playing" (any visible). panels: [label, selectors] or [label, null, button to press].
// msgs: short messages. alerts: warnings that make ☰ pulse while they are up.
export const SCREENS = Object.freeze({
  'truth-ave': { live: ['#touch'], panels: [['MAP', '#minimap,#compass'], ['TASKS', '.task-box,#nightmare'], ['HEALTH', '.bars'], ['GEAR', '#weapon-panel,#tac-belt,#combat-top,#killfeed'], ['INFO', '#entity-alert,.telemetry-box,#osm-credit']],
    msgs: '#voice-caption,#event-toast,.sync-sub,#talk-hud', alerts: '#entity-alert' },
  'killa-city': { live: ['#touch'], panels: [['HEALTH', '#kc-vitals'], ['GEAR', '#weapon-panel,#tac-belt'], ['MISSION', '#kc-extract,#combat-top,#killfeed'], ['BOARD', '#kc-leaderboard']], msgs: '#kc-banner,#voice-caption,#event-toast', alerts: '#kc-boss' },
  i70: { live: ['#i70-hud'], panels: [['SPEED', '.i70-dash'], ['TRIP', '.i70-left,.i70-top'], ['LIVE', null, '#i70-live-btn']], msgs: '#i70-toast', alerts: '' },
  estates: { live: ['#es-hud', '#es-fly'], panels: [['GAUGES', '#es-cluster'], ['RADIO', '#es-radio'], ['PLACE', '#es-where,#es-gps,#es-farm,#es-credit'], ['MISSION', '#es-mission,#es-chase'], ['HEALTH', '.rf-bars']], msgs: '#es-toast,.rf-status', alerts: '#es-chase' },
  'ozark-dive': { live: ['#dv-hud'], panels: [['GAUGES', '.dv-computer'], ['DIVE', '#dv-gps,#dv-loot,#dv-guide']], msgs: '#dv-caption,#dv-toast', alerts: '' },
  paramotor: { live: ['#pm-hud'], panels: [['GAUGES', '.pm-inst'], ['MAP', '#pm-map,#pm-nav,#pm-gps,#pm-credit'], ['TRICKS', '#pm-score,#pm-tricks'], ['MENU', '.pm-bar']], msgs: '#pm-chase,#pm-radio,#pm-ground,#pm-toast', alerts: '' },
  riverboat: { live: ['#rr-hud'], panels: [['BOAT', '.rr-inst'], ['RIVER', '#rr-howard,#rr-mile,#rr-gps,#rr-next']], msgs: '#rr-prompt,#rr-toast', alerts: '#rr-howard' },
  'bullet-train': { live: ['#bt-hud'], panels: [['SPEED', '.bt-inst'], ['TRIP', '#bt-mile,#bt-gps,#bt-next'], ['RIDERS', '#bt-board,#bt-net,#bt-feed']], msgs: '#bt-over,#bt-atp,#bt-cow,#bt-toast', alerts: '' },
  diesel: { live: ['#sd-hud'], panels: [['BOARD', '#sd-turn,.sd-side'], ['TRUCK', '.sd-cluster'], ['ROUTE', '#sd-nav,#sd-dockinfo']], msgs: '#sd-speedwarn,#sd-toast', alerts: '' },
  heist: { live: ['#hx-hud'], panels: [['JOB', '#hx-obj,#hx-alarm,#hx-boss'], ['HEALTH', '.hx-bars']], msgs: '#hx-toast', alerts: '#hx-alarm,#hx-boss' },
  'she-devil': { live: ['#sd-hud'], panels: [['MAP', '#sd-gps'], ['MISSION', '.sd-tl,#sd-hexbox'], ['SPEED', '.sd-br']], msgs: '#sd-duck,#sd-cap', alerts: '' },
  paseo: { live: ['#pd-hud'], panels: [['MAP', '#pd-gps'], ['DATE', '#pd-obj,#pd-swoonbox,.pd-tl'], ['SPEED', '.pd-br']], msgs: '#pd-park,#pd-cap', alerts: '' },
  prospect: { live: ['.pr-touch'], panels: [['INFO', '#pr-where,#pr-stat,#pr-crew']], msgs: '#pr-toast', alerts: '' },
  index: { host: '#walkStage', live: ['#walkStage'], panels: [['DO', '.ow-actions'], ['GO TO', '.walk-jumps'], ['TALK', '.ow-ask,.ow-emotes'], ['HUNT', '.ow-hunt'], ['MENU', '.ow-leave,.ow-tools,.ow-online']], msgs: '#walkHint,#owReading', alerts: '' },
});
// On every game page that has them.
const SHARED = [['EZ', '#ez-nav'], ['MUSIC', '#car-radio,.bb-jukebox,.sx8-dock'], ['WEATHER', '.bb-kcsky'], ['COMMS', null, '#bb-chat-btn']];
// The controller on each page: messages keep above these.
const CONTROLS = '#touch .touch-buttons,#touch .stick,.walk-controls,[class$="-touch"] button,.t-btns,.t-stick,.stick';
// Menus, stores, endings: the drawer steps aside while one of these is open.
const COVERS = '.modal,.overlay-screen,.kc-screen,.i70-panel,.es-panel,.rf-panel,.dv-panel,.pm-panel,.rr-panel,.bt-panel,.sd-panel,.hx-panel,.pd-panel,.pr-panel,.pr-cam,.ow-panel,.sd-call,.sd-page,.i70-pulled';

export function pageKey(path) { const m = /([a-z0-9-]+)\.html$/.exec(path || ''); return m ? m[1].replace(/-store(-\w+)?$/, '') : 'index'; }
export function isPhone(w) { return (w.matchMedia('(pointer: coarse)').matches || new URLSearchParams(w.location.search).has('touch')) && Math.min(w.innerWidth, w.innerHeight) <= 600; }

const YT = 'https://www.youtube-nocookie.com';

export function mountPhoneHud(cfg, page = '') {
  const host = (cfg.host && document.querySelector(cfg.host)) || document.body, all = cfg.panels.concat(SHARED);
  const make = (tag, id, cls) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; return e; };
  const root = make('div', 'ph'), menuBtn = make('button', 'ph-menu'), tabs = make('div', 'ph-tabs'), sheet = make('div', 'ph-sheet'), msgs = make('div', 'ph-msgs'), away = make('button', 'ph-away');
  root.dataset.page = page; msgs.hidden = true; tabs.hidden = true;
  // Howard 2026-12-27: the Music chain (this root, the sheet, the Music box)
  // is never display:none'd - iOS kills a song inside a display:none subtree.
  // "Away" for them is the ph-keep class: a 6px, see-through, untouchable
  // box that stays in the render tree, so a song put away keeps playing.
  root.classList.add('ph-keep'); sheet.classList.add('ph-keep');
  menuBtn.type = away.type = 'button'; menuBtn.textContent = '☰'; menuBtn.setAttribute('aria-label', 'Screens: map, health and more'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-controls', 'ph-tabs');
  away.textContent = '✕'; away.setAttribute('aria-label', 'Put this screen away'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Screens');
  sheet.append(away); root.append(menuBtn, tabs, sheet); host.append(root, msgs); document.body.classList.add('ph-on');
  const slots = [];
  let open = null, rootAway = true;

  const music = (fn) => { for (const f of sheet.querySelectorAll('#car-radio iframe,.bb-jukebox iframe')) f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: fn, args: [], id: f.parentElement.id === 'car-radio' ? 'car-radio' : 'bb-jukebox', channel: 'widget' }), YT); };
  function showTabs(on) { tabs.hidden = !on; menuBtn.setAttribute('aria-expanded', String(on)); if (on) refresh(); }
  function pull(s) {
    // Howard 2026-12-27: putting the Music screen away folds the players, it
    // does not pause them - the station, the car radio and the jukebox all
    // keep playing with the drawer closed.
    if (open?.label==='MUSIC'&&s?.label!=='MUSIC') globalThis.BBStation?.setExpanded(false);
    open = s; sheet.classList.toggle('ph-keep', !s); for (const o of slots) { if (o.box) { if (o.label === 'MUSIC') o.box.classList.toggle('ph-keep', o !== s); else o.box.hidden = o !== s; } o.tab.setAttribute('aria-pressed', String(o === s)); }
    if (s && s.label === 'MUSIC') { globalThis.BBStation?.setExpanded(true); music('unMute'); music('playVideo'); }
  }
  for (const [label, sel, press] of all) {
    const tab = make('button', '', 'ph-tab'); tab.type = 'button'; tab.textContent = label; tab.hidden = true; tab.setAttribute('aria-pressed', 'false'); tabs.append(tab);
    const box = sel ? make('div', '', 'ph-box') : null; if (box) { if (label === 'MUSIC') box.classList.add('ph-keep'); else box.hidden = true; sheet.append(box); }
    const s = { label, sel, press, tab, box }; slots.push(s);
    tab.addEventListener('click', () => { showTabs(false); if (press) document.querySelector(press)?.click(); else pull(open === s ? null : s); });
  }
  menuBtn.addEventListener('click', () => showTabs(tabs.hidden)); away.addEventListener('click', () => pull(null));
  // Howard 2026-12-27: a song keeps playing while its player is put away.
  // The old on-screen-only pause (a state-1 message from a Music-screen
  // player with the drawer closed used to pause it) is removed on purpose:
  // collapsing the player is visual only, on every game that uses this HUD.

  // Move the read-outs in. Games keep updating them by id; some are made later, so watch for those too.
  function adopt() {
    for (const s of slots) if (s.box) for (const e of document.querySelectorAll(s.sel)) {
      // The casino switches between the walker and rooms without a page load.
      if (page === 'index' && e.matches('.sx8-dock')) continue;
      if (!root.contains(e)) s.box.append(e);
    }
    for (const e of document.querySelectorAll(cfg.msgs)) if (!msgs.contains(e)) msgs.append(e);
  }
  adopt(); new MutationObserver(adopt).observe(document.body, { childList: true });

  const shown = (e) => { if (!e) return false; const r = e.getClientRects(); return r.length > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const casinoMusic = page === 'index' && slots.find(s => s.label === 'MUSIC');
  function placeCasinoMusic() {
    const station = globalThis.BBStation;
    const dock = station?.dockEl;
    if (!casinoMusic || !dock) return;
    const walking = shown(host);
    if (walking === (dock.parentElement === casinoMusic.box)) return;
    if (open === casinoMusic) pull(null);
    (walking ? casinoMusic.box : document.body).append(dock);
    station.place();
  }
  const usable = (e) => !e.hidden && !e.classList.contains('hidden') && (!e.matches('.bb-jukebox,#car-radio') || e.classList.contains('on')) && (e.tagName === 'CANVAS' || !!e.textContent.trim() || !!e.querySelector('canvas,iframe'));
  function refresh() { for (const s of slots) s.tab.hidden = s.box ? ![...s.box.children].some(usable) : !document.querySelector(s.press); }
  function tick() {
    placeCasinoMusic();
    const covered = document.body.classList.contains('oc-playing') || [...document.querySelectorAll(COVERS)].some((e) => !root.contains(e) && shown(e));
    const live = !covered && cfg.live.some((q) => shown(document.querySelector(q)));
    if (rootAway === live) { rootAway = !live; root.classList.toggle('ph-keep', rootAway); if (!live) { showTabs(false); if (open) pull(null); } }
    msgs.hidden = !live && !cfg.live.some((q) => shown(document.querySelector(q)));
    // Messages stop above the controller, never on it: a long one steps its type down, then scrolls out of sight.
    if (!msgs.hidden) {
      let floor = innerHeight; const top = msgs.getBoundingClientRect().top;
      for (const e of document.querySelectorAll(CONTROLS)) { if (!shown(e) || root.contains(e)) continue; const r = e.getBoundingClientRect(); if (r.width && r.top > top) floor = Math.min(floor, r.top); }
      msgs.style.maxHeight = Math.max(40, Math.round(floor - top - 8)) + 'px';
      msgs.classList.remove('tight'); if (msgs.scrollHeight > msgs.clientHeight + 1) msgs.classList.add('tight');
    }
    const warn = !!cfg.alerts && [...document.querySelectorAll(cfg.alerts)].some((e) => !e.hidden && !e.classList.contains('hidden'));
    menuBtn.classList.toggle('warn', warn && !open);
    if (!tabs.hidden) refresh();
  }
  // The drawer hides its own toggles while a world panel is open.
  if (page === 'index') {
    for (const id of ['owDecks', 'owHelp']) {
      const toggle = document.getElementById(id), panel = document.getElementById(id + 'Panel');
      if (!toggle || !panel) continue;
      const close = make('button', '', 'ow-btn ow-close');
      close.type = 'button';
      close.textContent = id === 'owDecks' ? 'Close decks' : 'Close help';
      close.addEventListener('click', () => {
        toggle.click();
        tick();
        toggle.focus();
      });
      panel.prepend(close);
    }
  }
  tick(); setInterval(tick, 300);
  return { pull, slots, get open() { return open && open.label; } };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const page = pageKey(location.pathname), cfg = SCREENS[page];
  if (cfg && isPhone(window)) window.PhoneHud = mountPhoneHud(cfg, page);
}
