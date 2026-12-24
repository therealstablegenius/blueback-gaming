/**
 * EZMERELDA · CO-PILOT — the talking map in your car (Truth Ave and I-70).
 * She rides with you: turn-by-turn to your next stop with real street names, calls you by your
 * Blueback name, warns you when police (or a Highway Patrol trooper) are coming, and keeps you company
 * with a dry, loyal wit. Her own character: a sharp AI partner who has your back — not anyone else's car.
 *
 *  Name: your Blueback account (GET /casino/me), else your Truth Ave callsign, else your world name.
 *  Voice: Web Speech (a female voice when the device has one); every line is also on her card.
 *  Mute: the 🔇 on her card (remembered). Lines are throttled so she never talks over herself.
 *  Nothing she says is sent anywhere.
 */
const MUTE_KEY = 'bb-ez-copilot-mute';
const FEMALE = ['samantha', 'karen', 'moira', 'tessa', 'fiona', 'serena', 'allison', 'ava', 'susan', 'zira', 'aria', 'jenny', 'emma', 'joanna', 'salli', 'kendra', 'kimberly', 'amy', 'nicole', 'female', 'woman'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const feet = (m) => m * 3.28084;

/** Distance in the way a navigator says it (US). */
export function spoken(m) {
  const ft = feet(m);
  if (ft < 150) return 'now';
  if (ft < 1000) return `in ${Math.round(ft / 50) * 50} feet`;
  const mi = m / 1609.34;
  if (mi < 0.35) return 'in a quarter mile';
  if (mi < 0.6) return 'in half a mile';
  if (mi < 1.5) return 'in about a mile';
  return `in ${Math.round(mi)} miles`;
}
/** Which way to go: relative bearing (radians, + = right). */
export function turnWord(rel) {
  const d = Math.abs(rel) * 180 / Math.PI;
  if (d < 20) return 'straight';
  if (d < 55) return rel > 0 ? 'bear right' : 'bear left';
  if (d < 140) return rel > 0 ? 'turn right' : 'turn left';
  return 'make a U-turn';
}

const LINES = {
  hello: ['Evening, {n}. Ezmerelda online. Seatbelt, please — humor me.', 'Hello, {n}. I have the map, you have the wheel. Let\u2019s not trade.', '{n}. Good to see you. Where are we causing trouble tonight?'],
  route: ['Routing you to {t}, {n}.', 'Next stop, {t}. I\u2019ll talk you in.', '{t} it is. Follow my voice.'],
  arrive: ['You\u2019ve arrived, {n}. {t}. Tasks are on foot — I\u2019ll keep the engine warm.', 'That\u2019s {t}. Nicely driven, {n}.', 'We\u2019re here. {t}. Out you go.'],
  policeNear: ['{n}, police behind us. {d} and closing.', 'Heads up, {n} — a cruiser is on our tail, {d} back.', 'Company, {n}. Patrol car {d} behind. I\u2019d take the next turn.'],
  policeAhead: ['{n}, police ahead, {d}. Find another street.', 'Cruiser up ahead, {d}. Let\u2019s not say hello.'],
  heat: ['That got noticed, {n}. You have a star now.', 'Two stars, {n}. I\u2019m not judging. I\u2019m logging.', 'The whole precinct knows your car now, {n}.'],
  clear: ['Clear, {n}. Nobody behind us.', 'We lost them. I would like that on my record.', 'All quiet. You can breathe now, {n}.'],
  howard: ['{n}, Howard\u2019s field is close. The engine won\u2019t take it — get out and run.', 'Temperature\u2019s spiking. That\u2019s Howard. Move, {n}.'],
  crash: ['That was a curb, {n}. I felt it.', 'Paint is temporary. Please don\u2019t make the frame temporary.', 'I\u2019ll add that one to your driving record.'],
  fast: ['{s} miles an hour, {n}. Bold.', 'We are doing {s}. I admire the confidence.', 'Speed noted: {s}. So is the speed limit.'],
  trooper: ['{n}, trooper in the median {d} ahead. Ease it to seventy.', 'Radar ahead, {d}. Seventy looks good on you, {n}.', 'Highway Patrol, {d} out. Let\u2019s be law-abiding citizens for one minute.'],
  chase: ['He\u2019s on us, {n}. Lose him or take the next town exit.', 'Lights in the mirror, {n}. Your move.'],
  stop: ['{t} coming up {d}, {n}. Food and gas at the star.', 'Exit for {t} {d}. I recommend snacks.'],
  music: ['Let\u2019s listen to {t}, {n}.', '{n}, this road calls for {t}. Turning it up.', 'My pick, {n}: {t}. Don\u2019t touch that dial.'],
  chaseMusic: ['They brought horses, {n}. I brought {t}. Ride.', 'Posse on our heels, {n}. {t} — that\u2019s the soundtrack now.'],
  idle: ['Quiet road. I like quiet roads.', 'For the record, {n}, I\u2019d have taken that turn too.', 'I\u2019m tracking three things: the road, the police, and your taste in music.'],
};

export function createCopilot(opts = {}) {
  const speechOn = () => !muted && typeof window !== 'undefined' && !!window.speechSynthesis;
  let muted = false; try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* */ }
  let name = opts.fallbackName || 'Driver', voice = null, last = {}, lastAny = -99, t = 0;
  let target = null, lastTurn = '', lastTurnAt = -99, arrived = false, policeState = 'none', heatShown = 0, lastFastAt = -99;

  // her card: a little talking map (arrow, distance, what she just said)
  if (!document.querySelector('link[data-ezc]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'ez-copilot.css'; l.dataset.ezc = '1'; document.head.append(l); }
  const card = document.createElement('div'); card.id = 'ez-nav'; card.hidden = true; card.dataset.real = '';
  card.innerHTML = '<div class="ezn-face" aria-hidden="true">EZ</div><div class="ezn-body"><div class="ezn-top"><span class="ezn-arrow" aria-hidden="true">▲</span><b class="ezn-dist"></b><span class="ezn-to"></span></div><div class="ezn-line" aria-live="polite"></div></div><button type="button" class="ezn-mute" title="Mute Ezmerelda">🔊</button>';
  document.body.append(card);
  const $ = (s) => card.querySelector(s), arrowEl = $('.ezn-arrow'), distEl = $('.ezn-dist'), toEl = $('.ezn-to'), lineEl = $('.ezn-line'), muteBtn = $('.ezn-mute');
  const paintMute = () => { muteBtn.textContent = muted ? '🔇' : '🔊'; muteBtn.setAttribute('aria-pressed', String(muted)); };
  function setMuted(value) {
    muted = !!value;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* */ }
    if (muted) { try { window.speechSynthesis?.cancel(); } catch { /* unsupported state */ } }
    paintMute(); opts.onMute?.(muted);
  }
  paintMute(); muteBtn.addEventListener('click', () => setMuted(!muted));

  function pickVoice() {
    try { const vs = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)); voice = vs.find((v) => FEMALE.some((h) => v.name.toLowerCase().includes(h))) || vs[0] || null; } catch { voice = null; }
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) { pickVoice(); window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }

  // who you are
  (async () => {
    try { const r = await fetch('/casino/me', { credentials: 'include' }); if (r.ok) { const u = await r.json(); const un = u && (u.username || (u.user && u.user.username)); if (un && !/^guest-/i.test(un)) name = un; } } catch { /* offline */ }
  })();
  if (opts.name && opts.name()) name = opts.name();

  function fill(s, v = {}) { return s.replace(/\{n\}/g, name).replace(/\{t\}/g, v.t || '').replace(/\{d\}/g, v.d || '').replace(/\{s\}/g, v.s || ''); }
  /** Say a line from a category (or a literal line), with a per-category cooldown. */
  function say(cat, v = {}, cool = 8, force = false) {
    if (!force && (t - (last[cat] ?? -99) < cool || t - lastAny < 2.5)) return false;
    const text = LINES[cat] ? fill(pick(LINES[cat]), v) : fill(cat, v);
    last[cat] = t; lastAny = t; lineEl.textContent = text; card.classList.remove('talk'); void card.offsetWidth; card.classList.add('talk');
    if (speechOn()) {
      try { const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 1.04; u.pitch = 1.08; window.speechSynthesis.speak(u); } catch { /* */ }
    }
    opts.onLine?.(text);
    return true;
  }
  function show(on) { card.hidden = !on; if (on && t - (last.hello ?? -999) > 600) { if (opts.name && opts.name()) name = opts.name(); say('hello', {}, 600, true); } }

  return {
    get name() { return name; }, setName(n) { if (n) name = n; }, say, show,
    /** She puts music on for where you are (artist name); chase = the horseback-chase soundtrack. */
    dj(artist, chase = false) { return say(chase ? 'chaseMusic' : 'music', { t: artist }, 0, true); }, get muted() { return muted; }, get voice() { return voice; }, setMuted,
    /** Set where we're going ({x, z, label}); she announces the new route. */
    route(tg) { if (!tg || (target && target.label === tg.label)) { target = tg || target; return; } target = tg; arrived = false; lastTurn = ''; say('route', { t: tg.label }, 3, true); },
    /**
     * Each frame while you drive in a city.
     * ctx: { dt, x, z, heading (forward = sin/cos), speed (m/s), street(x, z) → name, police: [{x, z}], heat, howardNear, crashed }
     */
    city(ctx) {
      t += ctx.dt;
      if (target) {
        const dx = target.x - ctx.x, dz = target.z - ctx.z, d = Math.hypot(dx, dz), rel = wrap(Math.atan2(dx, dz) - ctx.heading);
        arrowEl.style.transform = `rotate(${rel}rad)`; distEl.textContent = feet(d) < 1000 ? `${Math.round(feet(d) / 10) * 10} ft` : `${(d / 1609.34).toFixed(1)} mi`; toEl.textContent = target.label;
        if (d < 25 && !arrived) { arrived = true; say('arrive', { t: target.label }, 0, true); }
        else if (!arrived && ctx.speed > 2) {
          const w = turnWord(rel), lookAhead = Math.min(d, 60 + ctx.speed * 4);
          // a turn worth announcing, toward the street that leads there
          if (w !== 'straight' && (w !== lastTurn || t - lastTurnAt > 18)) {
            const sx = ctx.x + Math.sin(ctx.heading + rel) * lookAhead, sz = ctx.z + Math.cos(ctx.heading + rel) * lookAhead, st = ctx.street?.(sx, sz), here = ctx.street?.(ctx.x, ctx.z);
            const onto = st && st !== here ? ` onto ${titleCase(st)}` : '';
            if (t - lastAny >= 2.5) { sayLine(`${cap(spokenTurn(w, d))}${onto}.`); lastTurn = w; lastTurnAt = t; }
          } else if (w === 'straight' && lastTurn !== 'straight' && d > 300 && t - lastTurnAt > 10 && t - lastAny >= 2.5) { sayLine(`Straight on for ${spoken(d).replace('in ', '')} to ${target.label}.`); lastTurn = 'straight'; lastTurnAt = t; }
        }
      }
      // police
      let nearest = Infinity, ahead = false;
      for (const p of ctx.police || []) { const d = Math.hypot(p.x - ctx.x, p.z - ctx.z); if (d < nearest) { nearest = d; ahead = Math.abs(wrap(Math.atan2(p.x - ctx.x, p.z - ctx.z) - ctx.heading)) < 0.9; } }
      if (nearest < 260) { if (policeState !== 'near' || t - (last.policeNear ?? -99) > 25) { say(ahead ? 'policeAhead' : 'policeNear', { d: blocks(nearest) }, 12); policeState = 'near'; } }
      else if (policeState === 'near' && nearest > 500 && !(ctx.heat > 0)) { say('clear', {}, 10); policeState = 'none'; }
      if ((ctx.heat || 0) > heatShown) { say('heat', {}, 6, true); } heatShown = ctx.heat || 0;
      if (ctx.howardNear) say('howard', {}, 20);
      if (ctx.crashed) say('crash', {}, 15);
      const mph = ctx.speed * 2.23694;
      if (mph > 75 && t - lastFastAt > 40) { if (say('fast', { s: Math.round(mph) }, 40)) lastFastAt = t; }
      if (t - lastAny > 75 && ctx.speed > 3) say('idle', {}, 75);
    },
    /**
     * Each frame on I-70. ctx: { dt, mile, dir (+1 east), mph, trooperAheadMi (or null), chased, nextStop: {town, mi, food} }
     */
    highway(ctx) {
      t += ctx.dt;
      arrowEl.style.transform = 'rotate(0rad)';
      if (ctx.nextStop) { distEl.textContent = `${ctx.nextStop.mi.toFixed(1)} mi`; toEl.textContent = `★ ${ctx.nextStop.town}`; }
      if (ctx.trooperAheadMi !== null && ctx.trooperAheadMi < 1.3 && ctx.mph > 72) say('trooper', { d: ctx.trooperAheadMi < 0.4 ? 'right' : spoken(ctx.trooperAheadMi * 1609.34).replace('in ', '') }, 25);
      if (ctx.chased) say('chase', {}, 20);
      if (ctx.nextStop && ctx.nextStop.mi < 2.2 && ctx.nextStop.mi > 1.6) say('stop', { t: ctx.nextStop.town, d: 'in two miles' }, 60);
      if (ctx.mph > 95 && t - lastFastAt > 45) { if (say('fast', { s: Math.round(ctx.mph) }, 45)) lastFastAt = t; }
      if (t - lastAny > 90 && ctx.mph > 40) say('idle', {}, 90);
    },
  };
  function sayLine(text) { return say(text, {}, 0, true); }
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const titleCase = (s) => String(s).toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()).replace(/\bAve\b/, 'Avenue').replace(/\bSt\b/, 'Street');
function spokenTurn(w, d) { const when = spoken(Math.min(d, 400)); return w === 'make a U-turn' ? 'make a U-turn when you can' : `${when === 'now' ? '' : when + ', '}${w}`; }
function blocks(m) { const b = Math.max(1, Math.round(m / 100)); return b === 1 ? 'a block' : `${b} blocks`; }
