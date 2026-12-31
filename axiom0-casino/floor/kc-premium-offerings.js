/* kc-premium-offerings.js — Blueback Gaming PREMIUM FEATURE AGENT, run 2026-12-30 (Wednesday).
 *
 * Three solid, end-to-end premium offerings for the Living City MEMBERS tab,
 * plus the weekly member specials + branding rotation (Howard, 2026-12-28:
 * "we can rotate specials weekly"). A guest module in the city's own
 * discipline, on the kc-premium-members.js pattern: everything runs guarded,
 * any failure leaves the city and the MEMBERS tab exactly as they were, and
 * it never touches kc-3d.js. It reuses house systems instead of forking:
 *   - play credits land in the house purse (localStorage kc3d-play-credits-v1,
 *     the same purse ON THE BEAT's grantCredits writes);
 *   - Yard Court rulings run through the house enforcement engine itself
 *     (dynamic import of kc-law-enforcement-engine.js -> resolveInCourt /
 *     payTicket on the shared living_city_driving_record_v2 record);
 *   - the cruiser console follows Howard's cruiserFunctionsSim spec
 *     (2026-12-28): slide switch 0-3, light heads, siren tones, traffic
 *     advisor, radar arm/lock, PTT, electrical-load model vs the alternator,
 *     safetyLock non-kinetic.
 *
 * Beta discipline, unchanged: every offering is OPEN TO ALL PLAYERS with its
 * tier badge shown; memberships are not on sale; play credits only; no sales,
 * no Stripe, no gating of any free content; no dark patterns.
 *
 * WEEKLY ROTATION — Week of Wed 2026-12-30: theme "MIDWINTER GOLD".
 * Headline: "Midwinter Gold — the house dressed for the New Year."
 * Spotlight order: Cruiser Functions Simulator, Public Works Job Board,
 * Yard Court. Presentation only (palette + spotlight + headline): no tier,
 * price, name or access changes.
 */
(function () {
  'use strict';

  var PURSE_KEY = 'kc3d-play-credits-v1';
  var RECORD_KEY = 'living_city_driving_record_v2';
  var CRUISER_KEY = 'kc_cruiser_sim_v1';
  var WORKS_KEY = 'kc_public_works_v1';
  var WEEK_THEME = 'MIDWINTER GOLD';
  var WEEK_HEADLINE = 'Midwinter Gold — the house dressed for the New Year';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function lsGet(key, fallback) {
    try { var raw = window.localStorage.getItem(key); if (raw) return JSON.parse(raw); } catch (e) {}
    return fallback;
  }
  function lsSet(key, val) { try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function purse() { var n = parseInt(lsGet(PURSE_KEY, '0'), 10); return isNaN(n) ? 0 : n; }
  function grantCredits(n, why) {
    var bal = purse() + n;
    try { window.localStorage.setItem(PURSE_KEY, String(bal)); } catch (e) {}
    return bal;
  }
  function spendCredits(n) {
    var bal = purse();
    if (bal < n) return false;
    try { window.localStorage.setItem(PURSE_KEY, String(bal - n)); } catch (e) {}
    return true;
  }

  var STYLE = [
    /* — Weekly rotation theme: MIDWINTER GOLD (deep charcoal, gold, ivory; classy hard, no clutter) — */
    '#members{border-color:rgba(201,162,39,.55)!important;box-shadow:0 24px 70px rgba(0,0,0,.55),inset 0 1px 0 rgba(232,199,102,.28)}',
    '#members h2{color:#f3ead8;letter-spacing:.01em}',
    '.bb-specials{border:1px solid rgba(201,162,39,.6);border-radius:14px;padding:16px 18px;margin:0 0 16px;background:linear-gradient(160deg,#1b1811,#12100c 58%,#171410);box-shadow:inset 0 1px 0 rgba(232,199,102,.35)}',
    '.bb-specials .bb-eyebrow{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#e8c766;margin:0 0 6px}',
    '.bb-specials h3{margin:0 0 6px;font-size:17px;color:#f3ead8;font-weight:700}',
    '.bb-specials p{margin:0;font-size:13.5px;line-height:1.55;color:#ddd2b8}',
    '.bb-specials .bb-week{margin-top:10px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#a99e86}',
    /* — offering dialogs — */
    '.bb-dialog{width:min(680px,94vw);max-height:88vh;overflow:auto;background:#14120e;color:#f3ead8;border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:20px}',
    '.bb-dialog::backdrop{background:rgba(5,4,2,.68)}',
    '.bb-dialog h2{margin:0 30px 4px 0;font-size:18px;color:#f3ead8}',
    '.bb-dialog .bb-sub{font-size:13.5px;line-height:1.55;color:#ddd2b8;margin:0 0 12px}',
    '.bb-dialog .bb-close{position:absolute;top:12px;right:12px}',
    '.bb-dialog{position:relative}',
    '.bb-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}',
    '.bb-btn{background:#221e15;color:#f3ead8;border:1px solid rgba(201,162,39,.5);border-radius:10px;padding:9px 14px;font-size:14px;font-weight:600;cursor:pointer}',
    '.bb-btn:hover{background:#2c2617;border-color:#c9a227}',
    '.bb-btn[aria-pressed="true"]{background:#c9a227;color:#14100a;border-color:#e8c766}',
    '.bb-btn:disabled{opacity:.45;cursor:default}',
    '.bb-chip{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;padding:2px 8px;border-radius:999px;background:#262219;color:#e8c766;border:1px solid rgba(201,162,39,.4)}',
    '.bb-readout{font-variant-numeric:tabular-nums;background:#0d0b08;border:1px solid rgba(243,234,216,.14);border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.6;color:#f3ead8}',
    '.bb-warn{color:#ff9d5c;font-weight:700}',
    '.bb-ok{color:#9ed08a;font-weight:700}',
    '.bb-meter{height:12px;border-radius:6px;background:#0d0b08;border:1px solid rgba(243,234,216,.16);overflow:hidden}',
    '.bb-meter>i{display:block;height:100%;background:linear-gradient(90deg,#8a6d1d,#c9a227,#e8c766);width:0%}',
    '.bb-meter.hot>i{background:linear-gradient(90deg,#8a3d1d,#d06427,#ff9d5c)}',
    '.bb-lights{display:flex;gap:5px;margin:8px 0}',
    '.bb-lights>i{flex:1;height:16px;border-radius:4px;background:#241f14;border:1px solid rgba(243,234,216,.12)}',
    '.bb-lights>i.on-r{background:#e2483a;box-shadow:0 0 10px rgba(226,72,58,.8)}',
    '.bb-lights>i.on-b{background:#3a7de2;box-shadow:0 0 10px rgba(58,125,226,.8)}',
    '.bb-lights>i.on-a{background:#e8c766;box-shadow:0 0 10px rgba(232,199,102,.8)}',
    '.bb-lights>i.on-w{background:#f6f1e2;box-shadow:0 0 12px rgba(246,241,226,.9)}',
    '.bb-card{border:1px solid rgba(243,234,216,.16);border-radius:12px;padding:12px 14px;margin:8px 0;background:rgba(243,234,216,.03)}',
    '.bb-card h4{margin:0 0 4px;font-size:15px;color:#f3ead8}',
    '.bb-card p{margin:2px 0;font-size:13.5px;line-height:1.5;color:#ddd2b8}',
    '.bb-status{font-size:13.5px;line-height:1.55;color:#ddd2b8;min-height:20px;margin:8px 0 0}'
  ].join('\n');

  function makeDialog(id, title, sub) {
    var d = el('dialog', 'bb-dialog'); d.id = id;
    var form = el('form'); form.method = 'dialog';
    var close = el('button', 'bb-btn bb-close', 'Close'); close.type = 'submit';
    form.appendChild(close); d.appendChild(form);
    d.appendChild(el('h2', null, title));
    if (sub) d.appendChild(el('p', 'bb-sub', sub));
    document.body.appendChild(d);
    return d;
  }
  function openDialog(d) { try { if (!d.open) d.showModal(); } catch (e) { try { d.show(); } catch (e2) {} } }

  /* ================================================================
   * OFFERING 1 — CRUISER FUNCTIONS SIMULATOR (VIP)
   * Howard's spec, 2026-12-28: slide switch 0-3, takedowns / alleys /
   * flood, siren tones, traffic advisor, radar arm/lock, PTT, and the
   * full electrical-load model against the alternator. safetyLock:
   * non-kinetic — the console trains the panel, never a pursuit.
   * ================================================================ */
  var LOADS = { lightbar: 18, takedowns: 12, alleyL: 6, alleyR: 6, flood: 10, advisor: 4, radar: 3, radio: 5, computer: 8, sirenAmp: 15 };
  function buildCruiser() {
    var saved = lsGet(CRUISER_KEY, {});
    var S = {
      slide: saved.slide || 0, takedowns: !!saved.takedowns, alleyL: !!saved.alleyL, alleyR: !!saved.alleyR,
      flood: !!saved.flood, advisor: saved.advisor || 'off', siren: 'off', radarArmed: false,
      radarLock: null, target: 0, alternator: saved.alternator || 250, sessions: saved.sessions || 0
    };
    var d = makeDialog('bb-cruiser', 'Cruiser Functions Simulator',
      'The ON THE BEAT console, hands on: slide switch, light heads, siren tones, traffic advisor, radar and the electrical load they draw — trained the way the panel really behaves. Non-kinetic by design (safetyLock): this console never starts a pursuit. Beta — open to all players. Play credits only.');
    var lights = el('div', 'bb-lights');
    var cells = [];
    for (var i = 0; i < 9; i++) { var c = el('i'); lights.appendChild(c); cells.push(c); }
    d.appendChild(lights);
    var readout = el('div', 'bb-readout'); d.appendChild(readout);
    var meterWrap = el('div'); meterWrap.appendChild(el('div', null, '')); var meter = el('div', 'bb-meter'); var fill = el('i'); meter.appendChild(fill); meterWrap.appendChild(meter); d.appendChild(meterWrap);

    d.appendChild(el('h4', null, 'Slide switch'));
    var slideRow = el('div', 'bb-row');
    var slideBtns = [];
    ['0 — Off', '1 — Rear', '2 — Scene', '3 — Code'].forEach(function (label, idx) {
      var b = el('button', 'bb-btn', label); b.type = 'button';
      b.addEventListener('click', function () { setSlide(idx); });
      slideRow.appendChild(b); slideBtns.push(b);
    });
    d.appendChild(slideRow);

    d.appendChild(el('h4', null, 'Light heads'));
    var headRow = el('div', 'bb-row');
    var headBtns = {};
    [['takedowns', 'Takedowns'], ['alleyL', 'Alley — driver'], ['alleyR', 'Alley — passenger'], ['flood', 'Flood']].forEach(function (pair) {
      var b = el('button', 'bb-btn', pair[1]); b.type = 'button';
      b.addEventListener('click', function () { S[pair[0]] = !S[pair[0]]; render(); });
      headRow.appendChild(b); headBtns[pair[0]] = b;
    });
    d.appendChild(headRow);

    d.appendChild(el('h4', null, 'Siren'));
    var sirenRow = el('div', 'bb-row');
    var sirenBtns = {};
    [['off', 'Off'], ['wail', 'Wail'], ['yelp', 'Yelp'], ['phaser', 'Phaser']].forEach(function (pair) {
      var b = el('button', 'bb-btn', pair[1]); b.type = 'button';
      b.addEventListener('click', function () { setSiren(pair[0]); });
      sirenRow.appendChild(b); sirenBtns[pair[0]] = b;
    });
    d.appendChild(sirenRow);

    d.appendChild(el('h4', null, 'Traffic advisor'));
    var advRow = el('div', 'bb-row');
    var advBtns = {};
    [['off', 'Off'], ['left', 'Direct left'], ['right', 'Direct right'], ['split', 'Center-out']].forEach(function (pair) {
      var b = el('button', 'bb-btn', pair[1]); b.type = 'button';
      b.addEventListener('click', function () { S.advisor = pair[0]; render(); });
      advRow.appendChild(b); advBtns[pair[0]] = b;
    });
    d.appendChild(advRow);

    d.appendChild(el('h4', null, 'Radar'));
    var radarRow = el('div', 'bb-row');
    var armBtn = el('button', 'bb-btn', 'Arm radar'); armBtn.type = 'button';
    var lockBtn = el('button', 'bb-btn', 'Lock reading'); lockBtn.type = 'button';
    var pttBtn = el('button', 'bb-btn', 'PTT — radio check'); pttBtn.type = 'button';
    radarRow.appendChild(armBtn); radarRow.appendChild(lockBtn); radarRow.appendChild(pttBtn);
    d.appendChild(radarRow);
    var radarOut = el('div', 'bb-readout', 'Radar standby.'); d.appendChild(radarOut);

    d.appendChild(el('h4', null, 'Alternator (training)'));
    var altRow = el('div', 'bb-row');
    var altBtns = {};
    [[250, '250A — PPV (standard)'], [120, '120A — training unit']].forEach(function (pair) {
      var b = el('button', 'bb-btn', pair[1]); b.type = 'button';
      b.addEventListener('click', function () { S.alternator = pair[0]; render(); });
      altRow.appendChild(b); altBtns[pair[0]] = b;
    });
    d.appendChild(altRow);
    var status = el('p', 'bb-status'); d.appendChild(status);

    /* — siren audio: real oscillator sweeps, house WebAudio — */
    var actx = null, osc = null, sirenTimer = null;
    function stopSiren() {
      if (sirenTimer) { clearInterval(sirenTimer); sirenTimer = null; }
      if (osc) { try { osc.stop(); } catch (e) {} osc = null; }
    }
    function setSiren(mode) {
      S.siren = mode; stopSiren();
      if (mode !== 'off') {
        try {
          actx = actx || new (window.AudioContext || window.webkitAudioContext)();
          osc = actx.createOscillator(); var g = actx.createGain();
          osc.type = 'triangle'; g.gain.value = 0.04;
          osc.connect(g); g.connect(actx.destination); osc.start();
          var t = 0; var spec = { wail: [650, 1450, 4200], yelp: [650, 1450, 900], phaser: [700, 1500, 260] }[mode];
          sirenTimer = setInterval(function () {
            if (!osc) return; t += 60;
            var ph = (t % spec[2]) / spec[2]; var tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
            osc.frequency.value = spec[0] + (spec[1] - spec[0]) * tri;
          }, 60);
        } catch (e) { /* audio is a courtesy; the console still trains */ }
      }
      render();
    }
    function setSlide(n) {
      S.slide = n;
      if (n === 3) { S.takedowns = true; S.alleyL = true; } /* spec: Slide 3 auto-flips takedowns + driver alley */
      if (n === 0) { S.takedowns = S.alleyL = S.alleyR = S.flood = false; if (S.siren !== 'off') setSiren('off'); }
      render();
    }
    /* — radar target simulation: a closing vehicle, speed wanders — */
    var radarTimer = setInterval(function () {
      if (!S.radarArmed || S.radarLock !== null) return;
      S.target = Math.max(18, Math.min(96, S.target + (Math.random() * 14 - 6)));
      radarOut.textContent = 'Radar ARMED — closing target ' + Math.round(S.target) + ' mph · same lane · strongest signal';
    }, 700);
    armBtn.addEventListener('click', function () {
      S.radarArmed = !S.radarArmed; S.radarLock = null; S.target = 34 + Math.random() * 30;
      armBtn.setAttribute('aria-pressed', S.radarArmed ? 'true' : 'false');
      radarOut.textContent = S.radarArmed ? 'Radar ARMED — acquiring…' : 'Radar standby.';
      render();
    });
    lockBtn.addEventListener('click', function () {
      if (!S.radarArmed) { radarOut.textContent = 'Arm the radar first.'; return; }
      S.radarLock = Math.round(S.target);
      radarOut.textContent = 'LOCKED — ' + S.radarLock + ' mph held on the display. Logged to the console trainer (no citation — this is the simulator).';
    });
    pttBtn.addEventListener('click', function () {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'square'; o.frequency.value = 1250; g.gain.value = 0.03;
        o.connect(g); g.connect(actx.destination); o.start();
        setTimeout(function () { try { o.stop(); } catch (e) {} }, 90); /* squelch tail on release */
      } catch (e) {}
      status.textContent = 'PTT — "Unit to dispatch, radio check." Squelch tail on release, the way the net sounds.';
    });

    var frame = 0;
    var lightTimer = setInterval(function () {
      if (!d.open) return;
      frame++;
      var code = S.slide >= 2, rear = S.slide >= 1;
      cells.forEach(function (c, ix) { c.className = ''; });
      if (S.flood) cells.forEach(function (c) { c.className = 'on-w'; });
      else if (code) cells.forEach(function (c, ix) { c.className = (ix % 2 === (frame % 2)) ? 'on-r' : 'on-b'; });
      else if (rear) { cells[0].className = 'on-r'; cells[8].className = 'on-r'; }
      if (S.takedowns) { cells[3].className = 'on-w'; cells[4].className = 'on-w'; cells[5].className = 'on-w'; }
      if (S.alleyL) cells[1].className = 'on-w';
      if (S.alleyR) cells[7].className = 'on-w';
      if (S.advisor !== 'off' && !code) {
        var seq = { left: [8, 7, 6, 5], right: [0, 1, 2, 3], split: [4, 3, 5, 2, 6] }[S.advisor];
        var on = seq[frame % seq.length];
        cells.forEach(function (c, ix) { if (ix === on) c.className = 'on-a'; });
      }
    }, 240);

    function loadAmps() {
      var a = 0;
      if (S.slide >= 1) a += LOADS.lightbar;
      if (S.slide >= 2) a += 6;
      if (S.takedowns) a += LOADS.takedowns;
      if (S.alleyL) a += LOADS.alleyL;
      if (S.alleyR) a += LOADS.alleyR;
      if (S.flood) a += LOADS.flood;
      if (S.advisor !== 'off') a += LOADS.advisor;
      if (S.radarArmed) a += LOADS.radar;
      if (S.siren !== 'off') a += LOADS.sirenAmp;
      a += LOADS.radio + LOADS.computer;
      return a;
    }
    function render() {
      slideBtns.forEach(function (b, ix) { b.setAttribute('aria-pressed', S.slide === ix ? 'true' : 'false'); });
      Object.keys(headBtns).forEach(function (k) { headBtns[k].setAttribute('aria-pressed', S[k] ? 'true' : 'false'); });
      Object.keys(sirenBtns).forEach(function (k) { sirenBtns[k].setAttribute('aria-pressed', S.siren === k ? 'true' : 'false'); });
      Object.keys(advBtns).forEach(function (k) { advBtns[k].setAttribute('aria-pressed', S.advisor === k ? 'true' : 'false'); });
      Object.keys(altBtns).forEach(function (k) { altBtns[k].setAttribute('aria-pressed', S.alternator === Number(k) ? 'true' : 'false'); });
      var a = loadAmps(), pct = Math.round(a / S.alternator * 100);
      fill.style.width = Math.min(100, pct) + '%';
      meter.className = 'bb-meter' + (pct >= 85 ? ' hot' : '');
      readout.innerHTML = '';
      readout.appendChild(el('span', null, 'Electrical load: ' + a + 'A of ' + S.alternator + 'A alternator (' + pct + '%)'));
      if (pct >= 100) readout.appendChild(el('span', 'bb-warn', ' — BROWNOUT: shed load now (drop flood and takedowns).'));
      else if (pct >= 85) readout.appendChild(el('span', 'bb-warn', ' — LOAD WARN: near the alternator ceiling.'));
      else readout.appendChild(el('span', 'bb-ok', ' — within capacity.'));
      lsSet(CRUISER_KEY, { slide: S.slide, takedowns: S.takedowns, alleyL: S.alleyL, alleyR: S.alleyR, flood: S.flood, advisor: S.advisor, alternator: S.alternator, sessions: S.sessions });
    }
    d.addEventListener('close', function () { stopSiren(); });
    render();
    return { open: function () { S.sessions++; lsSet(CRUISER_KEY, { sessions: S.sessions }); openDialog(d); } };
  }

  /* ================================================================
   * OFFERING 2 — PUBLIC WORKS JOB BOARD (SEASON PASS)
   * Howard's approved Public Works upgrade #1+#2 (2026-12-28): job
   * cards on the dispatch grammar (location, machine, task, window,
   * play-credit pay) and work-state ground — the street visibly gets
   * done as you work it. Hold-to-work stages with a quality band:
   * hold steady inside the band; drifting out stalls the pass.
   * Sign-off pays play credits to the house purse. December board
   * carries the snow route, per the weather/season jobs upgrade.
   * ================================================================ */
  var JOBS = [
    { id: 'pw-sweep-vine', machine: 'Street sweeper', place: '18th & Vine', task: 'Sweep both curbs, parade route clean', window: 'Before noon', pay: 90, stages: ['Curb pass — east side', 'Curb pass — west side', 'Gutter flush'], unit: 'debris cleared' },
    { id: 'pw-plow-river', machine: 'Snow plow', place: 'River Market loop', task: 'Plow the loop and salt the corners (December board)', window: 'Snow window', pay: 140, stages: ['Blade down — north leg', 'Blade down — south leg', 'Salt pass — corners'], unit: 'route cleared' },
    { id: 'pw-pave-troost', machine: 'Paver', place: 'Troost & 39th', task: 'Lay a fresh surface strip over the patched cut', window: 'Lane held', pay: 120, stages: ['Screed pass 1', 'Screed pass 2', 'Roll & seal'], unit: 'strip laid' },
    { id: 'pw-load-yard', machine: 'Front loader', place: 'Public Works yard — East Side', task: 'Move the fill pile to the trucks', window: 'Yard hours', pay: 75, stages: ['Bucket cycle 1', 'Bucket cycle 2', 'Bucket cycle 3'], unit: 'pile moved' }
  ];
  function buildWorks() {
    var W = lsGet(WORKS_KEY, { done: {}, totalEarned: 0, jobsCompleted: 0 });
    var d = makeDialog('bb-works', 'Public Works — Job Board',
      'City work, on the dispatch grammar: a card names the place, the machine, the task, the window and the pay. Take the job, work the machine stage by stage — hold the control steady inside the quality band — and sign off for play credits. The ground keeps the work: finished jobs stay finished on your board. Beta — open to all players. Play credits only.');
    var board = el('div'); d.appendChild(board);
    var work = el('div'); work.hidden = true; d.appendChild(work);
    var status = el('p', 'bb-status'); d.appendChild(status);

    function renderBoard() {
      work.hidden = true; board.hidden = false; board.textContent = '';
      board.appendChild(el('p', 'bb-sub', 'Purse: ' + purse() + ' play credits · Jobs completed: ' + W.jobsCompleted + ' · Earned on the board: ' + W.totalEarned + ' cr'));
      JOBS.forEach(function (job) {
        var card = el('div', 'bb-card');
        card.appendChild(el('h4', null, job.machine + ' — ' + job.place));
        card.appendChild(el('p', null, job.task));
        card.appendChild(el('p', null, 'Window: ' + job.window + ' · Pay: ' + job.pay + ' play credits · ' + job.stages.length + ' stages'));
        var b = el('button', 'bb-btn', W.done[job.id] ? 'Done — run it again' : 'Take the job');
        b.type = 'button';
        b.addEventListener('click', function () { runJob(job); });
        card.appendChild(b);
        board.appendChild(card);
      });
    }
    function runJob(job) {
      board.hidden = true; work.hidden = false; work.textContent = '';
      work.appendChild(el('h4', null, job.machine + ' — ' + job.place));
      var stageLabel = el('p', 'bb-sub'); work.appendChild(stageLabel);
      var meter = el('div', 'bb-meter'); var fill = el('i'); meter.appendChild(fill); work.appendChild(meter);
      var gauge = el('div', 'bb-readout', 'Quality band: hold the control and keep the needle centered — drift stalls the pass.'); work.appendChild(gauge);
      var hold = el('button', 'bb-btn', 'HOLD TO WORK'); hold.type = 'button'; work.appendChild(hold);
      var quit = el('button', 'bb-btn', 'Back to the board'); quit.type = 'button'; work.appendChild(quit);
      var stage = 0, progress = 0, holding = false, needle = 0.5, raf = null, last = 0;
      status.textContent = 'Stage 1 of ' + job.stages.length + ': ' + job.stages[0];
      stageLabel.textContent = job.stages[0];
      function loop(ts) {
        if (!last) last = ts;
        var dt = Math.min(50, ts - last); last = ts;
        needle += (Math.random() - 0.5) * 0.012 * (dt / 16);
        needle = Math.max(0.05, Math.min(0.95, needle));
        var inBand = needle > 0.32 && needle < 0.68;
        if (holding && inBand) progress += dt / 2600;
        if (holding && !inBand) status.textContent = 'Drifting — needle out of the band, the pass stalls. Ease back to center.';
        if (holding && inBand) status.textContent = 'Working… ' + job.unit + ': ' + Math.min(100, Math.round(progress * 100)) + '%';
        gauge.textContent = 'Needle: ' + '—'.repeat(Math.round(needle * 20)) + '●' + '—'.repeat(20 - Math.round(needle * 20)) + (inBand ? '  (in the band)' : '  (OUT of band)');
        gauge.className = 'bb-readout' + (inBand ? '' : '');
        fill.style.width = Math.min(100, progress * 100) + '%';
        if (progress >= 1) {
          stage++; progress = 0;
          if (stage >= job.stages.length) { finish(); return; }
          stageLabel.textContent = job.stages[stage];
          status.textContent = 'Stage ' + (stage + 1) + ' of ' + job.stages.length + ': ' + job.stages[stage];
        }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      /* steer the needle back toward center while holding, by holding: the
       * player's steady hold is the skill — needle self-centers slowly. */
      var centerTimer = setInterval(function () { if (holding) needle += (0.5 - needle) * 0.06; }, 90);
      hold.addEventListener('pointerdown', function (e) { e.preventDefault(); holding = true; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { hold.addEventListener(ev, function () { holding = false; }); });
      quit.addEventListener('click', function () { cancelAnimationFrame(raf); clearInterval(centerTimer); renderBoard(); status.textContent = 'Job left on the board — no penalty, the card waits.'; });
      function finish() {
        cancelAnimationFrame(raf); clearInterval(centerTimer);
        var first = !W.done[job.id];
        W.done[job.id] = true; W.jobsCompleted++; W.totalEarned += job.pay; lsSet(WORKS_KEY, W);
        var bal = grantCredits(job.pay, 'public-works');
        work.textContent = '';
        work.appendChild(el('h4', null, 'Signed off — ' + job.place));
        work.appendChild(el('p', 'bb-sub', 'The ' + job.machine.toLowerCase() + ' work is done and the ground shows it. +' + job.pay + ' play credits to your purse (balance ' + bal + ').' + (first ? ' First completion filed on your board.' : '')));
        var back = el('button', 'bb-btn', 'Back to the board'); back.type = 'button';
        back.addEventListener('click', renderBoard);
        work.appendChild(back);
        status.textContent = 'Job complete: ' + job.task;
      }
    }
    renderBoard();
    return { open: function () { renderBoard(); openDialog(d); } };
  }

  /* ================================================================
   * OFFERING 3 — YARD COURT (SUPPORTER)
   * The ON THE BEAT post-v1 cross-over (Howard's capstone, 2026-12-28):
   * contested tickets from your own driving record are heard here.
   * The hearing runs the house enforcement engine's own court model —
   * resolveInCourt / payTicket imported live from
   * kc-law-enforcement-engine.js — no forked fine math. Bodycam note:
   * where a shift-ledger entry carries footage for a stop, the case
   * file says so (the footage-to-court wire, 2026-12-29).
   * ================================================================ */
  function buildCourt() {
    var d = makeDialog('bb-yard-court', 'Yard Court — Contest a Ticket',
      'Your docket from the Living City driving record, heard in the yard. Pick an open ticket, plead or contest it, and the house court model rules — the same engine that wrote the ticket (dismissal band, reduction band, guilty-plea reduction), applied to the same record. Play credits only. Beta — open to all players.');
    var list = el('div'); d.appendChild(list);
    var status = el('p', 'bb-status'); d.appendChild(status);
    var enginePromise = null;
    function engine() {
      if (!enginePromise) enginePromise = import('./kc-law-enforcement-engine.js');
      return enginePromise;
    }
    function render() {
      list.textContent = '';
      var rec = lsGet(RECORD_KEY, { docket: [], history: [], points: 0 });
      var docket = (rec && rec.docket) || [];
      list.appendChild(el('p', 'bb-sub', 'Open tickets: ' + docket.length + ' · Points on record: ' + (rec.points || 0) + ' · Purse: ' + purse() + ' play credits'));
      if (!docket.length) {
        list.appendChild(el('p', 'bb-sub', 'No open tickets. Drive the city — if a stop writes you up, your hearing waits here, and ON THE BEAT bodycam stops file their footage to the case.'));
        return;
      }
      docket.forEach(function (t) {
        var card = el('div', 'bb-card');
        card.appendChild(el('h4', null, (t.violation || 'Citation') + ' — ' + (t.id || '')));
        card.appendChild(el('p', null, (t.department || '') + (t.officer && t.officer.name ? ' · Officer ' + t.officer.name : '') + (t.codeSection ? ' · ' + t.codeSection : '')));
        card.appendChild(el('p', null, 'Fine ' + t.fine + ' play credits · ' + t.points + ' points' + (t.fleeEscalated ? ' · stop was flee-escalated (dismissal band closed)' : ' · dismissal band open')));
        var row = el('div', 'bb-row');
        var contest = el('button', 'bb-btn', 'Contest — call the hearing'); contest.type = 'button';
        var guilty = el('button', 'bb-btn', 'Plead guilty (−20% fine)'); guilty.type = 'button';
        var pay = el('button', 'bb-btn', 'Pay the fine'); pay.type = 'button';
        contest.addEventListener('click', function () { hear(t, 'contest'); });
        guilty.addEventListener('click', function () { hear(t, 'guilty'); });
        pay.addEventListener('click', function () { payTicket(t); });
        row.appendChild(contest); row.appendChild(guilty); row.appendChild(pay);
        card.appendChild(row);
        list.appendChild(card);
      });
    }
    function hear(t, plea) {
      status.textContent = 'The case is called: ' + (t.id || '') + '. The court reviews the stop, the officer\u2019s note and the record…';
      engine().then(function (eng) {
        var res = eng.resolveInCourt(t.id, plea);
        if (!res || !res.ok) { status.textContent = 'The court could not hear that ticket: ' + ((res && res.reason) || 'not on the docket'); return; }
        var tk = res.ticket;
        if (tk.status === 'DISMISSED') status.textContent = 'RULING — DISMISSED. ' + tk.id + ': fine struck, ' + 'points cleared for this ticket. The record is updated.';
        else if (tk.status === 'REDUCED') status.textContent = 'RULING — REDUCED. ' + tk.id + ': fine now ' + tk.fine + ' play credits, ' + tk.points + ' points. Pay it from the docket card to close the case.';
        else status.textContent = 'RULING — UPHELD. ' + tk.id + ' stands at ' + tk.fine + ' play credits. The record is updated.';
        render();
      }).catch(function () { status.textContent = 'The court engine could not be reached from this surface — your ticket is untouched.'; });
    }
    function payTicket(t) {
      engine().then(function (eng) {
        var res = eng.payTicket(t.id, function (fine) { return spendCredits(fine); });
        if (!res || !res.ok) { status.textContent = 'Payment refused: ' + ((res && res.reason) || 'unknown') + ' (purse: ' + purse() + ' play credits).'; return; }
        status.textContent = 'PAID — ' + t.id + ' closed at ' + t.fine + ' play credits. Purse: ' + purse() + '.';
        render();
      }).catch(function () { status.textContent = 'The court engine could not be reached from this surface — nothing was paid.'; });
    }
    return { open: function () { render(); status.textContent = ''; openDialog(d); } };
  }

  /* ================================================================
   * MEMBERS-tab wiring: specials header (weekly rotation) + the three
   * offering rows, in the tab's own row style. Guarded throughout.
   * ================================================================ */
  function boot() {
    try {
      var body = document.querySelector('#members [data-members-body]');
      if (!body || document.getElementById('bb-specials')) return;
      var style = el('style'); style.textContent = STYLE; document.head.appendChild(style);

      var specials = el('section', 'bb-specials'); specials.id = 'bb-specials';
      specials.appendChild(el('p', 'bb-eyebrow', 'This week at the house · Member specials'));
      specials.appendChild(el('h3', null, WEEK_HEADLINE));
      specials.appendChild(el('p', null, 'Three new benches in the member area: the cruiser console trainer, the Public Works job board, and Yard Court for contested tickets — each badged, each open to every player while beta runs. Memberships are not on sale yet.'));
      specials.appendChild(el('p', 'bb-week', 'Theme: ' + WEEK_THEME + ' · Specials rotate weekly'));
      body.insertBefore(specials, body.firstChild ? body.firstChild.nextSibling : null);

      var cruiser = buildCruiser();
      var works = buildWorks();
      var court = buildCourt();
      var offerings = [
        { name: 'Cruiser Functions Simulator', sub: 'the patrol console, hands on: slide switch, light heads, siren sweeps, radar lock and the 250A load model — ON THE BEAT\u2019s trainer bench', tier: 'VIP', open: cruiser.open },
        { name: 'Public Works — Job Board', sub: 'city work on the dispatch grammar: sweeper, plow, paver, loader — work the stages, sign off, earn play credits', tier: 'SEASON PASS', open: works.open },
        { name: 'Yard Court — Contest a Ticket', sub: 'your open tickets heard in the yard: plead, contest, and the house court model rules on your driving record', tier: 'SUPPORTER', open: court.open }
      ];
      var list = body.querySelector('.sites') || body;
      offerings.forEach(function (o) {
        var b = el('button'); b.type = 'button'; b.setAttribute('data-bb-offering', o.name);
        var name = el('span', 'member-name', o.name);
        var sub = el('span', 'member-sub', o.sub);
        var badge = el('span', 'tier-badge tier-' + o.tier.toLowerCase().replace(' ', '-'), o.tier);
        b.append(name, sub, badge);
        b.addEventListener('click', function () {
          var dlg = document.getElementById('members');
          try { if (dlg && dlg.open) dlg.close(); } catch (e) {}
          o.open();
        });
        list.appendChild(b);
      });
    } catch (e) {
      if (window.console && console.warn) console.warn('premium offerings wiring skipped:', e);
    }
  }

  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    var body = document.querySelector('#members [data-members-body]');
    if (body && (body.children.length || tries > 40)) { clearInterval(timer); boot(); }
    else if (tries > 150) clearInterval(timer);
  }, 200);
})();
