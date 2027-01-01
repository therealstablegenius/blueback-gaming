/**
 * kc-bigblue-dock.js — the Big Blue dock for the Living City.
 *
 * Howard's order, 2026-12-31: "Big blue will replace the map fishing sim" and
 * "Push to main go live build a nice ui." The map's Fish button opens this
 * dock; inside it, Big Blue — a Missouri River catfish simulator — runs in a
 * framed panel over the city. The city waits while you fish (kc-3d.js reads
 * this dialog's .open in its input/frame suspend checks, exactly as it did
 * for the old dock).
 *
 * This module is the frame and the dock ONLY. Howard's game files
 * (index.html / game.js / style.css / voice.js at /big-blue/) ship
 * byte-verbatim and are never edited by this layer; the game loads lazily
 * on first open so the map pays nothing for it until a player asks.
 *
 * House style: the map's own palette — deep river dark (#05080e), gold
 * (#f5b942), soft steel text (#b8c2d1 on #eef2f8).
 *
 * WHY NO STYLESHEET (diagnosis-led fix, 2027-01-01 — the same two-layer
 * fault the Visiphone dock cure fixed, confirmed here independently):
 * this dock's first builds carried their CSS in a JS-created <style>
 * element, and in the live page that sheet NEVER APPLIED. The kc-3d.html
 * Content Security Policy is `style-src 'self' 'sha256-…'`: the single
 * whitelisted hash (sha256-6NUMnVytM29hwON6F4ijaSpYltNC8eOm/kE7b/iSsoU=)
 * is kc-marinas-desk.js's style block, while this dock's sheet hashed
 * to sha256-htwH30d/3pr7YpBvjtrToIxlfCoSzJvbd4wSOeuqrB4= — a <style>
 * element whose text does not hash to a whitelisted value is discarded
 * whole by the browser. What the first visual check then photographed
 * was NOT this dock's design at all: stripped of its sheet, the native
 * <dialog> fell back to UA styling (white, fit-content, 1em padding),
 * and the page's `* { margin: 0 }` (kc-3d.css line 1; author origin
 * outranks the UA's `margin: auto`) pinned it top-left. The "dark navy
 * rounded panel" in that screenshot was the dock's own <header>,
 * painted by kc-3d.css's BARE header rules — line 5 (`header, …,
 * footer { position: fixed; background: rgba(11,15,24,.9); border:
 * 1px solid #343d4d; border-radius: 10px; }`) and line 10 (`header {
 * width: 390px; padding: 12px; … }`) — a fixed 390px dark bar holding
 * the title and premise, ~415×185 as rendered, while the game iframe
 * collapsed to the 300×150 replaced-element default beneath it (the
 * game's title screen bleeding through) and the dock's <footer> was
 * torn to the very bottom of the viewport, full width, by the same
 * line-5 rule plus kc-3d.css lines 31/87 (`footer { position: fixed;
 * left: 12px; right: 12px; max-height: 31px; white-space: nowrap; … }`).
 * Every rule below is therefore set through the CSSOM
 * (el.style.<prop> = …), which style-src does not govern — the same
 * mechanism the page's own boot watchdog relies on when it writes
 * style.cssText. No <style> element is created, and
 * setAttribute('style', …) is never used (that path IS treated as an
 * inline style attribute and would be blocked the same way). One
 * casualty, stated plainly: the ::backdrop tint/blur cannot be set
 * through the CSSOM, so the modal sits over the browser's default
 * backdrop; everything else from the old sheet is carried over.
 *
 * SECOND LAYER, same audit: kc-3d.css's bare element rules reach this
 * dock's header, footer and button (the only other elements with those
 * tag names in the document), so every property those rules touch is
 * painted explicitly below (position: static, width: auto, max-height:
 * none, white-space: normal, border: 0 before the one-sided borders) —
 * with the old sheet they were covered only where the sheet happened
 * to declare the same property, and position was never declared at
 * all. (No !important rule in any of the page's five sheets can reach
 * these elements — the only ones are [hidden] and scoped class rules —
 * so CSSOM inline values settle every conflict.)
 *
 * SIZING (definite at every link, no percentage-of-auto chains): the
 * dialog takes viewport-relative definite dimensions sized for the
 * game's own wide river scene — width: min(1180px, 96vw), height:
 * min(880px, 92dvh) — positioned fixed with all insets 0 and margin:
 * auto, the same centering pattern the page's own #city-news dialog
 * uses (kc-3d.css). Inside it a flex column: header (auto), body
 * (flex: 1 1 auto, min-height: 0), footer (auto); the game iframe
 * fills the body's flex-resolved (definite) height at width/height
 * 100%. At phone widths (≤700px, via matchMedia in JS, since no media
 * query can run) the dialog becomes the full-viewport sheet, as with
 * the sibling docks.
 */

const GAME_URL = '/big-blue/index.html';
const MDC_CREDIT = 'Fishing location data: Missouri Department of Conservation.';
const PREMISE = 'You are a half-pound blue catfish in the Missouri River at Kansas City. The state record is 130 pounds. Go get it.';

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
      width: 'min(1180px, 96vw)', height: 'min(880px, 92dvh)',
      borderRadius: '16px', border: '1px solid rgba(245,185,66,.45)',
    });
  }
}

function build() {
  dialog = document.createElement('dialog');
  dialog.id = 'bigblue-dock';
  dialog.setAttribute('aria-label', 'Big Blue — a Missouri River catfish simulator');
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
  wrap.className = 'bb-frame';
  paint(wrap, { display: 'flex', flexDirection: 'column', height: '100%' });

  const head = document.createElement('header');
  head.className = 'bb-head';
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
  kind.className = 'bb-kind';
  kind.textContent = 'Living City · Fishing';
  paint(kind, {
    margin: '0 0 2px', fontSize: '11px', letterSpacing: '.22em',
    color: '#8fa0b5', textTransform: 'uppercase',
  });
  const title = document.createElement('h2');
  title.className = 'bb-title';
  title.textContent = 'Big Blue';
  paint(title, {
    margin: '0', fontSize: 'clamp(22px,3.4vw,32px)', lineHeight: '1.05',
    letterSpacing: '.01em', color: '#f5b942', fontWeight: '700',
  });
  const premise = document.createElement('p');
  premise.className = 'bb-premise';
  premise.textContent = PREMISE;
  paint(premise, {
    margin: '4px 0 0', fontSize: 'clamp(13px,1.6vw,15px)', lineHeight: '1.45',
    color: '#b8c2d1', maxWidth: '62ch',
  });
  headText.append(kind, title, premise);
  const close = document.createElement('button');
  close.className = 'bb-close';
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
  body.className = 'bb-body';
  paint(body, { flex: '1 1 auto', minHeight: '0', background: '#02141f' });
  frame = document.createElement('iframe');
  frame.title = 'Big Blue: a Missouri River catfish simulator';
  frame.setAttribute('allow', 'autoplay; fullscreen');
  frame.setAttribute('loading', 'lazy');
  paint(frame, {
    display: 'block', width: '100%', height: '100%',
    border: '0', background: '#02141f',
  });
  body.append(frame);

  const foot = document.createElement('footer');
  foot.className = 'bb-foot';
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
  const credit = document.createElement('span');
  credit.textContent = MDC_CREDIT;
  const full = document.createElement('a');
  full.href = '/big-blue/';
  full.textContent = 'Open Big Blue on its own page ↗';
  paint(full, { color: '#f5b942', textDecoration: 'none' });
  full.addEventListener('mouseenter', () => { full.style.textDecoration = 'underline'; });
  full.addEventListener('mouseleave', () => { full.style.textDecoration = 'none'; });
  full.addEventListener('focus', () => { full.style.outline = '2px solid #f5b942'; full.style.outlineOffset = '2px'; });
  full.addEventListener('blur', () => { full.style.outline = ''; full.style.outlineOffset = ''; });
  foot.append(credit, full);

  wrap.append(head, body, foot);
  dialog.append(wrap);
  document.body.append(dialog);
}

/**
 * Open the Big Blue dock over the city. `say` is the city's narrator
 * (optional): the dock introduces itself on first open and signs off on
 * close, in the same voice the old dock used.
 */
export function openBigBlue({ say } = {}) {
  if (!dialog) build();
  if (dialog.open) return;
  if (!loaded) {
    frame.src = GAME_URL;
    loaded = true;
  }
  dialog.showModal();
  if (say && !announced) {
    announced = true;
    say('Big Blue. ' + PREMISE);
  }
  dialog.addEventListener('close', function onClose() {
    dialog.removeEventListener('close', onClose);
    if (say) say('Back from the river. The city kept your place.');
  });
}

/** Mirrors bb-fishing's Dock.active contract for any caller that asks. */
export const BigBlueDock = {
  get active() {
    return !!(dialog && dialog.open);
  },
};
