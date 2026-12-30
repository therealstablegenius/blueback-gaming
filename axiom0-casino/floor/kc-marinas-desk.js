// kc-marinas-desk.js — Blueback Marinas launch desk (connection pass, 2026-12-29).
//
// The MEMBERS "Boat — the Blueback Marinas desk" entry used to fire a bare
// setMode('boat') wherever the player happened to stand. This desk is the
// service front for the marinas: pick a riverfront, travel there, and the
// boat launches when you arrive (kc-boat.js physics, unchanged). Launching
// where you stand stays one tap away. Free, like the whole map.
//
// Host hooks (from kc-3d.js): { go(lat, lon, label), setMode(mode),
// say(text), playerLatLon() -> {lat, lon} }.

const LAUNCHES = [
  { id: 'missouri-river-market', name: 'Missouri River — River Market, Kansas City', lat: 39.1105, lon: -94.5813, blurb: 'The home water. Launch at the River Market riverfront and run the Missouri past downtown.' },
  { id: 'mississippi-arch', name: 'Mississippi River — St. Louis Arch riverfront', lat: 38.6247, lon: -90.1848, blurb: 'The big river at the Arch. Launch on the St. Louis riverfront and ride the Mississippi.' },
];

const STYLE = `
#marinas-panel{position:fixed;right:12px;bottom:76px;width:min(92vw,344px);z-index:60;color:#f3ead2;
 background:linear-gradient(160deg,#23211d,#171512);border:1px solid #c9a227;border-radius:14px;
 box-shadow:0 18px 50px rgba(0,0,0,.55);padding:14px 14px 12px;font:14px/1.45 system-ui,sans-serif}
#marinas-panel h3{margin:0 0 2px;font-size:16px;letter-spacing:.04em;color:#e8c85a}
#marinas-panel .sub{margin:0 0 10px;color:#cfc4a3;font-size:12.5px}
#marinas-panel .launch{display:block;width:100%;text-align:left;margin:8px 0;padding:10px 12px;border-radius:10px;
 border:1px solid #8a7420;background:#262219;color:#f3ead2;cursor:pointer}
#marinas-panel .launch b{display:block;font-size:14px;color:#e8c85a}
#marinas-panel .launch span{font-size:12.5px;color:#cfc4a3}
#marinas-panel .launch:hover{border-color:#c9a227;background:#2e2817}
#marinas-panel .plain{margin-top:6px}
#marinas-panel .close{position:absolute;top:8px;right:10px;background:none;border:none;color:#cfc4a3;font-size:18px;cursor:pointer}
#marinas-panel .note{margin:10px 0 0;font-size:12px;color:#a99e7d}
`;

function haversineM(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function createMarinasDesk(host) {
  let panel = null, poll = null;

  function ensurePanel() {
    if (panel) return panel;
    if (!document.getElementById('marinas-style')) {
      const st = document.createElement('style'); st.id = 'marinas-style'; st.textContent = STYLE;
      document.head.append(st);
    }
    panel = document.createElement('section');
    panel.id = 'marinas-panel';
    panel.hidden = true;
    const launches = LAUNCHES.map((L) =>
      `<button type="button" class="launch" data-launch="${L.id}"><b>${L.name}</b><span>${L.blurb}</span></button>`).join('');
    panel.innerHTML =
      `<button type="button" class="close" data-close aria-label="Close">×</button>` +
      `<h3>Blueback Marinas</h3><p class="sub">Pick a riverfront — you travel there, and the boat launches when you arrive.</p>` +
      launches +
      `<button type="button" class="launch plain" data-launch="here"><b>Launch where you stand</b><span>The classic way: a boat, right here, right now.</span></button>` +
      `<p class="note">Launches are free. The boat rides the same water as always — rivers and lakes, no gates.</p>`;
    panel.addEventListener('click', (ev) => {
      const close = ev.target.closest('[data-close]');
      if (close) { hide(); return; }
      const btn = ev.target.closest('[data-launch]');
      if (!btn) return;
      const id = btn.getAttribute('data-launch');
      if (id === 'here') { hide(); host.setMode('boat'); host.say('Launched where you stand — the water is yours.'); return; }
      const L = LAUNCHES.find((x) => x.id === id);
      if (L) launchAt(L);
    });
    document.body.append(panel);
    return panel;
  }

  function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }

  function launchAt(L) {
    hide();
    host.go(L.lat, L.lon, L.name);
    host.say('On your way to ' + L.name + ' — the boat launches when you arrive.');
    stopPoll();
    const started = Date.now();
    poll = setInterval(() => {
      let here = null;
      try { here = host.playerLatLon(); } catch { /* position not ready yet */ }
      const arrived = here && haversineM(here, L) < 80;
      if (arrived || Date.now() - started > 45000) {
        stopPoll();
        host.setMode('boat');
        host.say(arrived ? 'Welcome to ' + L.name + ' — launched.' : 'Launched — the boat rides from wherever the trip set you down.');
      }
    }, 600);
  }

  function hide() { if (panel) panel.hidden = true; }
  function open() { ensurePanel(); panel.hidden = false; }

  return { open, close: hide };
}
