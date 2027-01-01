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
 */

const GAME_URL = '/big-blue/index.html';
const MDC_CREDIT = 'Fishing location data: Missouri Department of Conservation.';
const PREMISE = 'You are a half-pound blue catfish in the Missouri River at Kansas City. The state record is 130 pounds. Go get it.';

const CSS = `
#bigblue-dock{box-sizing:border-box;width:min(1180px,96vw);height:min(880px,94dvh);max-width:none;max-height:none;margin:auto;padding:0;border:1px solid rgba(245,185,66,.45);border-radius:16px;background:#05080e;color:#eef2f8;overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,.65)}
#bigblue-dock::backdrop{background:rgba(2,6,12,.72);backdrop-filter:blur(3px)}
#bigblue-dock .bb-frame{display:flex;flex-direction:column;height:100%}
#bigblue-dock .bb-head{display:flex;align-items:flex-start;gap:14px;padding:14px 18px 10px;border-bottom:1px solid rgba(245,185,66,.25);background:linear-gradient(180deg,#0a1220,#05080e)}
#bigblue-dock .bb-title{margin:0;font-size:clamp(22px,3.4vw,32px);line-height:1.05;letter-spacing:.01em;color:#f5b942;font-weight:700}
#bigblue-dock .bb-kind{margin:0 0 2px;font-size:11px;letter-spacing:.22em;color:#8fa0b5;text-transform:uppercase}
#bigblue-dock .bb-premise{margin:4px 0 0;font-size:clamp(13px,1.6vw,15px);line-height:1.45;color:#b8c2d1;max-width:62ch}
#bigblue-dock .bb-close{margin-left:auto;flex:none;background:transparent;color:#f5b942;border:1px solid rgba(245,185,66,.6);border-radius:9px;padding:8px 14px;font:inherit;font-size:13px;cursor:pointer}
#bigblue-dock .bb-close:hover{background:rgba(245,185,66,.12)}
#bigblue-dock .bb-close:focus-visible{outline:2px solid #f5b942;outline-offset:2px}
#bigblue-dock .bb-body{flex:1;min-height:0;background:#02141f}
#bigblue-dock .bb-body iframe{display:block;width:100%;height:100%;border:0;background:#02141f}
#bigblue-dock .bb-foot{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;padding:9px 18px;border-top:1px solid rgba(245,185,66,.25);background:#05080e;font-size:12px;color:#8fa0b5}
#bigblue-dock .bb-foot a{color:#f5b942;text-decoration:none}
#bigblue-dock .bb-foot a:hover{text-decoration:underline}
@media (max-width:700px){#bigblue-dock{width:100vw;height:100dvh;border-radius:0;border:0}}
`;

let dialog = null;
let frame = null;
let loaded = false;
let announced = false;

function build() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  dialog = document.createElement('dialog');
  dialog.id = 'bigblue-dock';
  dialog.setAttribute('aria-label', 'Big Blue — a Missouri River catfish simulator');

  const wrap = document.createElement('div');
  wrap.className = 'bb-frame';

  const head = document.createElement('header');
  head.className = 'bb-head';
  const headText = document.createElement('div');
  const kind = document.createElement('p');
  kind.className = 'bb-kind';
  kind.textContent = 'Living City · Fishing';
  const title = document.createElement('h2');
  title.className = 'bb-title';
  title.textContent = 'Big Blue';
  const premise = document.createElement('p');
  premise.className = 'bb-premise';
  premise.textContent = PREMISE;
  headText.append(kind, title, premise);
  const close = document.createElement('button');
  close.className = 'bb-close';
  close.type = 'button';
  close.textContent = 'Back to the city';
  close.addEventListener('click', () => dialog.close());
  head.append(headText, close);

  const body = document.createElement('div');
  body.className = 'bb-body';
  frame = document.createElement('iframe');
  frame.title = 'Big Blue: a Missouri River catfish simulator';
  frame.setAttribute('allow', 'autoplay; fullscreen');
  frame.setAttribute('loading', 'lazy');
  body.append(frame);

  const foot = document.createElement('footer');
  foot.className = 'bb-foot';
  const credit = document.createElement('span');
  credit.textContent = MDC_CREDIT;
  const full = document.createElement('a');
  full.href = '/big-blue/';
  full.textContent = 'Open Big Blue on its own page ↗';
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
