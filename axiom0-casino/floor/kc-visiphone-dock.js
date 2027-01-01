/**
 * kc-visiphone-dock.js — the Blueback Visiphone dock for the Living City.
 *
 * Howard's order, 2026-12-31: "We will add visiphone to games" / "Add a
 * tab for it in map" / "Go live." The Visiphone tab in the actions bar
 * (built and wired by kc-3d.js behind safeFeature) opens this dock; inside
 * it, the Blueback Visiphone — the house video phone at
 * https://visiphone.bluebackgaming.com — runs in a framed panel over the
 * city. The city waits while you talk (kc-3d.js reads this dialog's .open
 * in its input/frame suspend checks, exactly as it does for the Big Blue
 * dock).
 *
 * This module is the frame and the dock ONLY. The phone itself is the
 * Visiphone app on its own subdomain, never copied or edited by this
 * layer; it loads lazily on first open so the map pays nothing for it
 * until a player asks. The kc-3d.html policy admits that one origin in
 * frame-src (Worker script line added by the deployer, additive), and
 * the frame below delegates camera/microphone/fullscreen/display-capture
 * to it — a call still asks the player's own permission in the browser,
 * every time.
 *
 * House style: the map's own palette — deep river dark (#05080e), gold
 * (#f5b942), soft steel text (#b8c2d1 on #eef2f8) — mirroring
 * kc-bigblue-dock.js so the two docks read as one family.
 *
 * WHY NO STYLESHEET (diagnosis-led fix, 2027-01-01): this dock's first
 * builds carried their CSS in a JS-created <style> element, and in the
 * live page that sheet NEVER APPLIED. The kc-3d.html Content Security
 * Policy is `style-src 'self' 'sha256-…'` with no 'unsafe-inline', and
 * the single whitelisted hash belongs to another module's style block
 * (kc-marinas-desk.js) — a <style> element whose text does not hash to
 * a whitelisted value is discarded whole by the browser. Stripped of
 * its sheet, the native <dialog> fell back to UA styling (white,
 * fit-content, 1em padding) and the page's own `* { margin: 0 }`
 * (kc-3d.css line 1; author origin outranks the UA's `margin: auto`)
 * pinned it to the top-left, while the iframe collapsed to the 300×150
 * replaced-element default — the small white panel with a dark strip
 * the parent browser check photographed. Every rule below is therefore
 * set through the CSSOM (el.style.<prop> = …), which style-src does
 * not govern — the same mechanism the page's own boot watchdog relies
 * on when it writes style.cssText. No <style> element is created, and
 * setAttribute('style', …) is never used (that path IS treated as an
 * inline style attribute and would be blocked the same way). One
 * casualty, stated plainly: the ::backdrop tint/blur cannot be set
 * through the CSSOM, so the modal sits over the browser's default
 * backdrop; everything else from the old sheet is carried over.
 *
 * SECOND LAYER, same audit: kc-3d.css also carries BARE element rules
 * for the page's own chrome — `header, …, footer { position: fixed; … }`
 * (line 5), `header { width: 390px; … }` (line 10, narrower variants in
 * its media queries), `footer { max-height: 31px; white-space: nowrap;
 * … }` (lines 31/87), `button { … }` (line 6). The dock's header,
 * footer and button are the only other elements with those tag names
 * in the document, so every property those rules touch is painted
 * explicitly below (position: static, width: auto, max-height: none,
 * white-space: normal, border: 0 before the one-sided borders) — with
 * the old sheet they were covered only where the sheet happened to
 * declare the same property, and position was never declared at all.
 * (No !important rule in any of the page's five sheets can reach these
 * elements — the only ones are [hidden] and scoped class rules — so
 * CSSOM inline values settle every conflict.)
 *
 * SIZING (definite at every link, no percentage-of-auto chains): the
 * dialog takes viewport-relative definite dimensions —
 * width: min(1100px, 96vw), height: min(880px, 92dvh) — positioned
 * fixed with all insets 0 and margin: auto, the same centering pattern
 * the page's own #city-news dialog uses (kc-3d.css). Inside it a
 * flex column: header (auto), body (flex: 1 1 auto, min-height: 0),
 * footer (auto). The stage inside the body is height: 100% of the
 * body's flex-resolved (definite) height, aspect-ratio 7/10 — the
 * phone app's own balance point, where its --screen terms
 * min(64vh, 86vw, 580px) keep the round screen at its designed size —
 * capped by max-width/max-height: 100%, centered by the body's flex;
 * the iframe absolutely fills the relative stage. At phone widths
 * (≤700px, via matchMedia in JS, since no media query can run) the
 * dialog becomes the full-viewport sheet, as before.
 */

const PHONE_URL = 'https://visiphone.bluebackgaming.com';
const LINE = 'Private, peer-to-peer video calls with a host-controlled door. No account, no app store.';

/**
 * Set styles through the CSSOM, one property at a time. This is the
 * only styling channel this page's CSP cannot discard (see header).
 */
function paint(el, props) {
  for (const k of Object.keys(props)) el.style[k] = props[k];
}

let dialog = null;
let frame = null;
let loaded = false;
let announced = false;

/** Desktop geometry vs. the full-viewport phone sheet (≤700px). */
function paintDialogSize() {
  if (!dialog) return;
  if (window.matchMedia('(max-width: 700px)').matches) {
    paint(dialog, { width: '100vw', height: '100dvh', borderRadius: '0', border: '0' });
  } else {
    paint(dialog, {
      width: 'min(1100px, 96vw)', height: 'min(880px, 92dvh)',
      borderRadius: '16px', border: '1px solid rgba(245,185,66,.45)',
    });
  }
}

function build() {
  dialog = document.createElement('dialog');
  dialog.id = 'visiphone-dock';
  dialog.setAttribute('aria-label', 'Blueback Visiphone — the video phone');
  paint(dialog, {
    boxSizing: 'border-box',
    position: 'fixed', top: '0', right: '0', bottom: '0', left: '0', margin: 'auto',
    maxWidth: 'none', maxHeight: 'none',
    padding: '0',
    background: '#05080e', color: '#eef2f8',
    overflow: 'hidden',
    boxShadow: '0 24px 80px rgba(0,0,0,.65)',
  });
  paintDialogSize();
  window.matchMedia('(max-width: 700px)').addEventListener('change', paintDialogSize);

  const wrap = document.createElement('div');
  wrap.className = 'vp-frame';
  paint(wrap, { display: 'flex', flexDirection: 'column', height: '100%' });

  const head = document.createElement('header');
  head.className = 'vp-head';
  paint(head, {
    // position/width/maxHeight/overflow/border/borderRadius first:
    // they neutralize kc-3d.css's bare `header` rules (see header note).
    position: 'static', width: 'auto', maxHeight: 'none', overflow: 'visible',
    border: '0', borderRadius: '0',
    display: 'flex', alignItems: 'flex-start', gap: '14px',
    padding: '14px 18px 10px',
    borderBottom: '1px solid rgba(245,185,66,.25)',
    background: 'linear-gradient(180deg,#0a1220,#05080e)',
  });
  const headText = document.createElement('div');
  const kind = document.createElement('p');
  kind.className = 'vp-kind';
  kind.textContent = 'Living City · Video Phone';
  paint(kind, {
    margin: '0 0 2px', fontSize: '11px', letterSpacing: '.22em',
    color: '#8fa0b5', textTransform: 'uppercase',
  });
  const title = document.createElement('h2');
  title.className = 'vp-title';
  title.textContent = 'Blueback Visiphone';
  paint(title, {
    margin: '0', fontSize: 'clamp(22px,3.4vw,32px)', lineHeight: '1.05',
    letterSpacing: '.01em', color: '#f5b942', fontWeight: '700',
  });
  const line = document.createElement('p');
  line.className = 'vp-line';
  line.textContent = LINE;
  paint(line, {
    margin: '4px 0 0', fontSize: 'clamp(13px,1.6vw,15px)', lineHeight: '1.45',
    color: '#b8c2d1', maxWidth: '62ch',
  });
  headText.append(kind, title, line);
  const close = document.createElement('button');
  close.className = 'vp-close';
  close.type = 'button';
  close.textContent = 'Back to the city';
  paint(close, {
    marginLeft: 'auto', flex: 'none',
    background: 'transparent', color: '#f5b942',
    border: '1px solid rgba(245,185,66,.6)', borderRadius: '9px',
    padding: '8px 14px', font: 'inherit', fontSize: '13px', cursor: 'pointer',
  });
  // The old sheet's :hover / :focus-visible, carried as listeners —
  // pseudo-classes are the other thing the CSSOM cannot express.
  close.addEventListener('mouseenter', () => { close.style.background = 'rgba(245,185,66,.12)'; });
  close.addEventListener('mouseleave', () => { close.style.background = 'transparent'; });
  close.addEventListener('focus', () => { close.style.outline = '2px solid #f5b942'; close.style.outlineOffset = '2px'; });
  close.addEventListener('blur', () => { close.style.outline = ''; close.style.outlineOffset = ''; });
  close.addEventListener('click', () => dialog.close());
  head.append(headText, close);

  const body = document.createElement('div');
  body.className = 'vp-body';
  paint(body, {
    flex: '1 1 auto', minHeight: '0',
    background: '#02141f',
    display: 'flex', justifyContent: 'center',
  });
  const stage = document.createElement('div');
  stage.className = 'vp-stage';
  paint(stage, {
    position: 'relative',
    height: '100%', aspectRatio: '7 / 10',
    maxWidth: '100%', maxHeight: '100%',
    flex: 'none',
    boxShadow: '0 0 60px rgba(0,0,0,.55)',
  });
  frame = document.createElement('iframe');
  frame.title = 'Blueback Visiphone — video phone';
  frame.setAttribute('allow', 'camera; microphone; fullscreen; display-capture');
  frame.setAttribute('loading', 'lazy');
  paint(frame, {
    display: 'block',
    position: 'absolute', top: '0', right: '0', bottom: '0', left: '0',
    width: '100%', height: '100%',
    border: '0', background: '#02141f',
  });
  stage.append(frame);
  body.append(stage);

  const foot = document.createElement('footer');
  foot.className = 'vp-foot';
  paint(foot, {
    // Same neutralization for kc-3d.css's bare `footer` rules
    // (position: fixed, max-height: 31px, white-space: nowrap, …).
    position: 'static', maxHeight: 'none', whiteSpace: 'normal', overflow: 'visible',
    border: '0', borderRadius: '0',
    display: 'flex', flexWrap: 'wrap', gap: '6px 16px', alignItems: 'center',
    padding: '9px 18px',
    borderTop: '1px solid rgba(245,185,66,.25)',
    background: '#05080e', fontSize: '12px', color: '#8fa0b5',
  });
  const note = document.createElement('span');
  note.textContent = 'The phone opens right here, over the city.';
  const full = document.createElement('a');
  full.href = PHONE_URL;
  full.target = '_blank';
  full.rel = 'noopener';
  full.textContent = 'Open the Visiphone ↗';
  paint(full, { color: '#f5b942', textDecoration: 'none' });
  full.addEventListener('mouseenter', () => { full.style.textDecoration = 'underline'; });
  full.addEventListener('mouseleave', () => { full.style.textDecoration = 'none'; });
  full.addEventListener('focus', () => { full.style.outline = '2px solid #f5b942'; full.style.outlineOffset = '2px'; });
  full.addEventListener('blur', () => { full.style.outline = ''; full.style.outlineOffset = ''; });
  foot.append(note, full);

  wrap.append(head, body, foot);
  dialog.append(wrap);
  document.body.append(dialog);
}

/**
 * Open the Visiphone dock over the city. `say` is the city's narrator
 * (optional): the dock introduces itself on first open and signs off on
 * close, in the same voice the Big Blue dock uses.
 */
export function openVisiphone({ say } = {}) {
  if (!dialog) build();
  if (dialog.open) return;
  if (!loaded) {
    frame.src = PHONE_URL;
    loaded = true;
  }
  dialog.showModal();
  if (say && !announced) {
    announced = true;
    say('Blueback Visiphone. ' + LINE);
  }
  dialog.addEventListener('close', function onClose() {
    dialog.removeEventListener('close', onClose);
    if (say) say('Back from the Visiphone. The city kept your place.');
  });
}

/** Mirrors the BigBlueDock.active contract for any caller that asks. */
export const VisiphoneDock = {
  get active() {
    return !!(dialog && dialog.open);
  },
};
