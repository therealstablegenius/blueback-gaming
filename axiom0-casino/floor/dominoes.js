'use strict';
/**
 * DOMINOES — double-six, you vs Ezmerelda (house AI, labeled honestly).
 * Play credits score only, not playing for cash. Pure logic exported
 * for tests; UI is phone-first, big tappable tiles, decluttered.
 */
(function () {
  function buildSet() {
    const tiles = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) tiles.push([a, b]);
    return tiles;
  }
  function shuffle(tiles, rng) {
    const t = tiles.slice();
    for (let i = t.length - 1; i > 0; i--) {
      const j = Math.floor((rng || Math.random)() * (i + 1));
      [t[i], t[j]] = [t[j], t[i]];
    }
    return t;
  }
  function playable(hand, ends) {
    if (!ends) return hand.slice();
    return hand.filter((t) => t[0] === ends[0] || t[1] === ends[0] || t[0] === ends[1] || t[1] === ends[1]);
  }
  function place(board, tile, end) {
    // board: array of [a,b] oriented left->right. Returns new board or null.
    if (!board.length) return [[tile[0], tile[1]]];
    const left = board[0][0], right = board[board.length - 1][1];
    if (end === 'left') {
      if (tile[1] === left) return [[tile[0], tile[1]]].concat(board);
      if (tile[0] === left) return [[tile[1], tile[0]]].concat(board);
      return null;
    }
    if (tile[0] === right) return board.concat([[tile[0], tile[1]]]);
    if (tile[1] === right) return board.concat([[tile[1], tile[0]]]);
    return null;
  }
  function endsOf(board) {
    return board.length ? [board[0][0], board[board.length - 1][1]] : null;
  }
  function pips(hand) { return hand.reduce((s, t) => s + t[0] + t[1], 0); }
  function aiMove(hand, board) {
    const ends = endsOf(board);
    const options = playable(hand, ends);
    if (!options.length) return null;
    // Shed heaviest tile first; doubles early. Deterministic given hand.
    const sorted = options.slice().sort((x, y) =>
      (y[0] + y[1] + (y[0] === y[1] ? 3 : 0)) - (x[0] + x[1] + (x[0] === x[1] ? 3 : 0)));
    const tile = sorted[0];
    if (!ends) return { tile, end: 'right' };
    const canLeft = tile[0] === ends[0] || tile[1] === ends[0];
    return { tile, end: canLeft ? 'left' : 'right' };
  }
  const api = { buildSet, shuffle, playable, place, endsOf, pips, aiMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined') return;
  window.Axiom0Dominoes = api;

  const $ = (id) => document.getElementById(id);
  let mode = 'classic', F = null, fivesAiBusy = false;
  let hand = [], aiHand = [], boneyard = [], board = [], selected = null, over = false, paused = false, aiDue = false;
  const EZ = {
    start: 'Dominoes, darling? I deal fair and flirt unfair. Your move — make it pretty.',
    play: ['Oh, bold. I like a player who commits.', 'Mm, noted. Watch my hands, not my smile.', 'Cute. My turn to be trouble.'],
    ai: ['There. Try to keep up, handsome.', 'I warned you I was naughty at this table.', 'Your move, sugar. No pressure.'],
    draw: 'Drawing from the boneyard? Desperate looks good on you.',
    win: 'You beat me. I demand a rematch and a compliment.',
    lose: 'House wins, honey. The Oracle saw it all — no hard feelings.',
    blocked: 'Blocked board. Even I cannot charm a tile into fitting.',
  };
  const PIPS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function tileEl(tile, cls, onClick) {
    const b = document.createElement(onClick ? 'button' : 'span');
    if (onClick) b.type = 'button'; else b.setAttribute('role', 'img');
    b.className = 'dom-tile ' + (cls || '');
    b.setAttribute('aria-label', 'domino ' + tile[0] + ' ' + tile[1]);
    [tile[0], tile[1]].forEach((n, i) => {
      if (i) { const d = document.createElement('span'); d.className = 'dom-div'; b.appendChild(d); }
      const half = document.createElement('span'); half.className = 'dom-half';
      half.setAttribute('aria-hidden', 'true');
      for (const cell of PIPS[n]) {
        const dot = document.createElement('span'); dot.className = 'dom-pip';
        dot.style.gridArea = (Math.floor(cell / 3) + 1) + ' / ' + (cell % 3 + 1);
        half.appendChild(dot);
      }
      b.appendChild(half);
    });
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function say(line) { $('domEz').textContent = line;
    if(document.body.dataset.room==='dominoes'&&document.body.dataset.view==='room')window.BBAudio?.speak(line,line===EZ.win?'won':line===EZ.lose?'lost':line===EZ.blocked?'tie':line===EZ.start?'dominoes':EZ.ai.includes(line)?'turn':''); }
  function status(t) { $('domStatus').textContent = t; }
  // Keep focus in the room when a render replaces the player's controls.
  // The hand itself is a temporary focus target while the house takes its turn.
  function render() {
    const handEl = $('domHand'), endPick = $('domEndPick'), armPick = $('domArmPick');
    const previous = document.activeElement;
    const inHand = handEl.contains(previous);
    const inChoice = endPick.contains(previous) || armPick.contains(previous);
    const persistent = ['domDraw', 'domPause', 'domResume', 'domStop'].some(id => previous === $(id));
    const label = inHand ? previous.getAttribute('aria-label') : null;
    const choiceText = inChoice ? previous.textContent : null;
    if (mode === 'fives') fivesRender();
    else classicRender();

    if ((!inHand && !inChoice && !persistent) ||
        document.body.dataset.room !== 'dominoes' || document.body.dataset.view !== 'room') return;

    const available = el => el && !el.disabled && !el.closest('[hidden]') && el.getClientRects().length > 0;
    const choices = [...endPick.querySelectorAll('button'), ...armPick.querySelectorAll('button')].filter(available);
    const tiles = [...handEl.querySelectorAll('button')].filter(available);
    let next = null;
    if (over) next = $('domNew');
    else if (paused) next = $('domPause');
    else if (inHand && choices.length) next = choices[0];
    else if (inChoice && choices.length) next = choices.find(el => el.textContent === choiceText) || choices[0];
    else if (inHand && previous !== handEl) {
      next = tiles.find(el => el.getAttribute('aria-label') === label);
    } else if (previous === handEl || previous === $('domDraw')) {
      next = available(previous) && previous !== handEl ? previous : tiles[0] || $('domDraw');
    } else if (persistent && available(previous)) return;
    else if (persistent) next = $('domPause');

    if (!available(next)) {
      handEl.setAttribute('role', 'group');
      handEl.tabIndex = -1;
      next = handEl;
    }
    if (available(next) && next !== document.activeElement) next.focus();
  }
  function classicRender() {
    const b = $('domBoard'); b.textContent = '';
    if (!board.length) { const s = document.createElement('span'); s.className = 'dom-empty'; s.textContent = 'Tap a tile to open the board'; b.appendChild(s); }
    board.forEach((t) => b.appendChild(tileEl(t, 'on-board' + (t[0] === t[1] ? ' double' : ''))));
    const ends = endsOf(board);
    $('domEnds').textContent = ends ? 'Open ends: ' + ends[0] + '  ·  ' + ends[1] : '';
    const h = $('domHand'); h.textContent = '';
    const can = playable(hand, ends);
    hand.forEach((t) => {
      const ok = !over && can.includes(t);
      const el = tileEl(t, 'in-hand' + (ok ? ' playable' : ' dim') + (selected === t ? ' selected' : ''), () => pick(t));
      el.disabled = !ok;
      h.appendChild(el);
    });
    $('domCounts').textContent = 'You: ' + hand.length + ' tiles · Ezmerelda (house AI): ' + aiHand.length + ' · Boneyard: ' + boneyard.length;
    $('domDraw').disabled = over || paused || can.length > 0;
    h.querySelectorAll('button').forEach((x) => { if (paused) x.disabled = true; });
    $('domVeil').hidden = !paused;
    $('domPause').hidden = over;
    $('domPause').textContent = paused ? 'Resume' : 'Pause';
    $('domPause').setAttribute('aria-pressed', String(paused));
    $('domNew').textContent = over ? 'New game' : 'Restart';
    $('domStop').disabled = over;
    $('domDraw').textContent = boneyard.length ? 'Draw from boneyard' : 'Pass';
    const both = selected && ends && (selected[0] === ends[0] || selected[1] === ends[0]) && (selected[0] === ends[1] || selected[1] === ends[1]) && ends[0] !== ends[1];
    $('domEndPick').hidden = !both;
  }
  function pick(tile) {
    if (paused || over) return;
    const ends = endsOf(board);
    if (!ends) return play(tile, 'right');
    const canL = tile[0] === ends[0] || tile[1] === ends[0];
    const canR = tile[0] === ends[1] || tile[1] === ends[1];
    if (canL && canR && ends[0] !== ends[1]) { selected = tile; render(); status('Which end, darling?'); return; }
    play(tile, canL ? 'left' : 'right');
  }
  function play(tile, end) {
    const next = place(board, tile, end);
    if (!next) return;
    board = next;window.BBAudio?.cue("tile"); hand = hand.filter((t) => t !== tile); selected = null;
    say(EZ.play[Math.floor(Math.random() * EZ.play.length)]);
    render();
    if (finishIfDone()) return;
    status('Ezmerelda is thinking…');
    queueAi(650);
  }
  function queueAi(ms) { aiDue = true; setTimeout(() => { if (!paused) aiTurn(); }, ms); }
  function setPaused(on) {
    if (over && on) return;
    paused = on;
    status(on ? 'Paused. Take your time, darling.' : (aiDue ? 'Ezmerelda is thinking…' : 'Your move.'));
    render();
    if (!on && aiDue) setTimeout(() => { if (!paused) aiTurn(); }, 400);
  }
  function stopGame() {
    if (over) return;
    over = true; paused = false; aiDue = false; selected = null;
    say('Table closed. Come back whenever you want a rematch, sugar.');
    status('Game stopped. Tap New game for a fresh shuffle.');
    render();
  }
  function aiTurn() {
    if (mode === 'fives') return fivesAi();
    if (over || paused) return;
    aiDue = false;
    let move = aiMove(aiHand, board);
    while (!move && boneyard.length) { aiHand.push(boneyard.pop()); move = aiMove(aiHand, board); }
    if (!move) { status('Ezmerelda passes. Your move.'); render(); return finishIfDone(); }
    board = place(board, move.tile, move.end);window.BBAudio?.cue("tile");
    aiHand = aiHand.filter((t) => t !== move.tile);
    say(EZ.ai[Math.floor(Math.random() * EZ.ai.length)]);
    status('Your move.');
    render(); finishIfDone();
  }
  function finishIfDone() {
    const ends = endsOf(board);
    const blocked = ends && !playable(hand, ends).length && !playable(aiHand, ends).length && !boneyard.length;
    if (!hand.length || !aiHand.length || blocked) {
      over = true;
      const mine = pips(hand), hers = pips(aiHand);
      aiDue = false; paused = false;
      if (!hand.length || mine < hers) { say(EZ.win); window.EzCheckin?.win(); status('You win — ' + mine + ' pips left vs her ' + hers + '. Play credits pride only, nothing redeemable.'); }
      else if (!aiHand.length || hers < mine) { say(EZ.lose); status('Ezmerelda wins — ' + hers + ' pips left vs your ' + mine + '.'); }
      else { say(EZ.blocked); status('Dead heat at ' + mine + ' pips. The record calls it even.'); }
      render(); return true;
    }
    return false;
  }
  function newGame() {
    if (mode === 'fives') return fivesNew(true);
    const deck = shuffle(buildSet());
    hand = deck.slice(0, 7); aiHand = deck.slice(7, 14); boneyard = deck.slice(14);
    board = []; selected = null; over = false; paused = false; aiDue = false;
    say(EZ.start); status('Your move — tap a tile.');
    render();
  }

  // ---------- All Fives · 4-way spinner (engine: dominoes-allfives.js) ----------
  const UNIT = 26;
  function halfEl(n) {
    const h = document.createElement('span'); h.className = 'dom-fhalf'; h.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 9; i++) { const c = document.createElement('i'); if ((PIPS[n] || []).includes(i)) c.className = 'on'; h.appendChild(c); }
    return h;
  }
  function boardTileEl(t) {
    const e = document.createElement('span'); e.className = 'dom-ftile' + (t.rot === 90 ? ' vert' : '') + (t.dbl ? ' double' : '');
    e.setAttribute('role', 'img');
    e.setAttribute('aria-label', 'domino ' + t.a + ' ' + t.b);
    e.appendChild(halfEl(t.a)); const dv = document.createElement('span'); dv.className = 'dom-fdiv'; e.appendChild(dv); e.appendChild(halfEl(t.b));
    const w = (t.rot === 90 ? 1 : 2) * UNIT, hgt = (t.rot === 90 ? 2 : 1) * UNIT;
    e.style.width = w + 'px'; e.style.height = hgt + 'px'; e.dataset.cx = t.cx; e.dataset.cy = t.cy; return e;
  }
  const ARM_LABEL = { LEFT: 'Left', RIGHT: 'Right', UP: 'Up', DOWN: 'Down', CENTER: 'Open here' };
  function fivesStatusLine(s) {
    $('domScore').hidden = false;
    $('domScore').textContent = 'You ' + s.scores.player + ' · Ezmerelda (house AI) ' + s.scores.ai + ' · first to ' + s.target + ' · round ' + s.round;
  }
  function fivesNew(fresh) {
    if (fresh || !F || F.matchOver) F = new window.AllFivesDominoes.AllFives({ target: 100 }); else F.newRound();
    selected = null; over = false; paused = false; aiDue = false; fivesAiBusy = false;
    say(fresh || !F.round ? EZ.start : 'New round. Highest double leads, sugar.'); render();
    if (F.turn === 'ai') { status('Ezmerelda leads — she holds the highest double.'); fivesQueue(700); } else status('You lead — tap a tile.');
  }
  function fivesQueue(ms) { aiDue = true; setTimeout(() => { if (!paused) fivesAi(); }, ms); }
  function fivesRender() {
    const s = F.snapshot(), b = $('domBoard'); b.textContent = ''; b.classList.add('fives');
    fivesStatusLine(s);
    if (!s.tiles.length) { const e = document.createElement('span'); e.className = 'dom-empty'; e.textContent = 'Tap a tile to open the board'; b.appendChild(e); }
    else {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      s.tiles.forEach((t) => { const w = t.rot === 90 ? 1 : 2, h = t.rot === 90 ? 2 : 1; x0 = Math.min(x0, t.cx - w / 2); x1 = Math.max(x1, t.cx + w / 2); y0 = Math.min(y0, t.cy - h / 2); y1 = Math.max(y1, t.cy + h / 2); });
      const pad = 1, grid = document.createElement('div'); grid.className = 'dom-grid';
      grid.style.width = ((x1 - x0 + pad * 2) * UNIT) + 'px'; grid.style.height = ((y1 - y0 + pad * 2) * UNIT) + 'px';
      s.tiles.forEach((t) => { const el = boardTileEl(t), w = t.rot === 90 ? 1 : 2, h = t.rot === 90 ? 2 : 1; el.style.left = ((t.cx - w / 2 - x0 + pad) * UNIT) + 'px'; el.style.top = ((t.cy - h / 2 - y0 + pad) * UNIT) + 'px'; grid.appendChild(el); });
      const gw = (x1 - x0 + pad * 2) * UNIT, gh = (y1 - y0 + pad * 2) * UNIT, sc = Math.min(1, Math.max(120, (b.clientWidth || 360) - 24) / gw);
      grid.style.transformOrigin = 'top left'; grid.style.transform = 'scale(' + sc.toFixed(3) + ')';
      const wrap = document.createElement('div'); wrap.className = 'dom-gridwrap'; wrap.style.width = Math.ceil(gw * sc) + 'px'; wrap.style.height = Math.ceil(gh * sc) + 'px';
      wrap.appendChild(grid); b.appendChild(wrap);
    }
    $('domEnds').textContent = s.tiles.length ? 'Open ends: ' + s.active.map((k) => ARM_LABEL[k] + ' ' + s.arms[k].pip + (s.arms[k].dbl ? '×2' : '')).join('  ·  ') + '  ·  count ' + s.sum : '';
    const moves = F.legalMoves('player'), playableIds = new Set(moves.map((m) => m.tile.id)), h = $('domHand'); h.textContent = '';
    s.player.forEach((t) => {
      const ok = !over && !s.roundOver && s.turn === 'player' && playableIds.has(t.id) && !paused;
      const el = tileEl([t.a, t.b], 'in-hand' + (ok ? ' playable' : ' dim') + (selected && selected.id === t.id ? ' selected' : ''), () => fivesPick(t));
      el.disabled = !ok; h.appendChild(el);
    });
    $('domCounts').textContent = 'You: ' + s.player.length + ' tiles · Ezmerelda (house AI): ' + s.aiCount + ' · Boneyard: ' + s.boneyard;
    const canMove = moves.length > 0;
    $('domDraw').disabled = over || paused || s.roundOver || s.turn !== 'player' || canMove;
    $('domDraw').textContent = s.boneyard ? 'Draw from boneyard' : 'Pass';
    $('domVeil').hidden = !paused; $('domPause').hidden = over; $('domPause').textContent = paused ? 'Resume' : 'Pause';
    $('domPause').setAttribute('aria-pressed', String(paused)); $('domStop').disabled = over;
    $('domNew').textContent = (over || s.matchOver) ? 'New match' : 'Restart'; $('domEndPick').hidden = true;
    const ap = $('domArmPick'); ap.textContent = '';
    if (selected && !over && s.turn === 'player') {
      const opts = moves.filter((m) => m.tile.id === selected.id); ap.hidden = opts.length < 2;
      opts.forEach((m) => { const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = ARM_LABEL[m.arm] + (m.points ? ' · +' + m.points : ''); bt.addEventListener('click', () => fivesPlay(selected, m.arm)); ap.appendChild(bt); });
    } else ap.hidden = true;
    if (s.roundOver && !over) fivesRoundCard(s);
  }
  function fivesRoundCard(s) {
    const ap = $('domArmPick'); ap.hidden = false; ap.textContent = '';
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'spin small'; bt.textContent = s.matchOver ? 'New match' : 'Next round';
    bt.addEventListener('click', () => fivesNew(s.matchOver)); ap.appendChild(bt);
  }
  function fivesPick(t) {
    if (paused || over || !F || F.turn !== 'player' || F.roundOver) return;
    const opts = F.legalMoves('player').filter((m) => m.tile.id === t.id);
    if (!opts.length) return;
    if (opts.length === 1) return fivesPlay(t, opts[0].arm);
    selected = t; render(); status('Which end, darling? Points are on the buttons.');
  }
  function fivesPlay(t, arm) {
    const r = F.play('player', t.id, arm); if (!r) return;
    selected = null; window.BBAudio?.cue('tile'); say(r.points ? 'Fives! ' + r.points + ' to you. Careful — I count too.' : EZ.play[Math.floor(Math.random() * EZ.play.length)]);
    render(); fivesAfter(r.points, 'You');
  }
  function fivesAfter(points, who) {
    const s = F.snapshot();
    if (s.roundOver) return fivesEnd(s);
    status((points ? who + ' scored ' + points + '. ' : '') + (s.turn === 'player' ? 'Your move.' : 'Ezmerelda is thinking…'));
    if (s.turn === 'ai') fivesQueue(750);
    else if (!F.legalMoves('player').length && !s.boneyard) { status('Nothing fits and the boneyard is empty — you pass.'); setTimeout(() => { if (F.pass('player')) { render(); fivesAfter(0, 'You'); } }, 900); }
  }
  function fivesEnd(s) {
    render();
    const you = s.roundWinner === 'player', note = s.roundNote ? ' (' + s.roundNote + ')' : '';
    if (s.matchOver) { over = true; say(you ? EZ.win : EZ.lose); if (you) window.EzCheckin?.win(); status((you ? 'You win the match ' : 'Ezmerelda wins the match ') + s.scores.player + '–' + s.scores.ai + '. Play credits pride only, nothing redeemable.'); render(); return; }
    say(s.roundWinner ? (you ? 'You took the round.' : 'My round, handsome.') : EZ.blocked); status((s.roundWinner ? (you ? 'You win the round' : 'Ezmerelda wins the round') : 'Dead heat') + note + '. Tap Next round.');
  }
  function fivesDrawTap() {
    if (!F || F.turn !== 'player' || F.roundOver) return;
    if (F.boneyard.length) { F.drawOne('player'); say(EZ.draw); render(); if (!F.legalMoves('player').length && !F.boneyard.length) fivesAfter(0, 'You'); return; }
    if (F.pass('player')) { render(); fivesAfter(0, 'You'); }
  }
  function fivesAi() {
    if (over || paused || !F || F.turn !== 'ai' || F.roundOver || fivesAiBusy) return;
    aiDue = false; fivesAiBusy = true;
    try {
      let mv = F.aiMove();
      while (!mv && F.boneyard.length) { F.drawOne('ai'); mv = F.aiMove(); }
      if (!mv) { const passed = F.pass('ai'); render(); status('Ezmerelda passes. Your move.'); if (F.roundOver) fivesEnd(F.snapshot()); else if (passed && F.turn === 'ai') fivesQueue(500); return; }
      const r = F.play('ai', mv.tile.id, mv.arm); window.BBAudio?.cue('tile');
      say(r && r.points ? 'Fives. ' + r.points + ' for the house. Try to keep up.' : EZ.ai[Math.floor(Math.random() * EZ.ai.length)]);
      render(); fivesAfter(r ? r.points : 0, 'Ezmerelda');
    } finally { fivesAiBusy = false; }
  }
  function setMode(m) {
    if (m === mode) return;
    if (!over && ((mode === 'classic' && board.length) || (mode === 'fives' && F && F.tiles.length)) && !window.confirm('Switch game? The current hand is dropped.')) return;
    mode = m; $('domBoard').classList.toggle('fives', m === 'fives');
    $('domModeClassic').setAttribute('aria-pressed', String(m === 'classic')); $('domModeFives').setAttribute('aria-pressed', String(m === 'fives'));
    $('domModeClassic').classList.toggle('on', m === 'classic'); $('domModeFives').classList.toggle('on', m === 'fives');
    $('domScore').hidden = m !== 'fives'; $('domArmPick').hidden = true;
    $('domRules').textContent = m === 'fives'
      ? 'All Fives · double-six · 7 tiles each · highest double leads and becomes the spinner · every play scores the open ends when they add to a multiple of 5 (a double at an end counts both halves) · first to 100. Play credits pride only — not playing for cash. Ezmerelda is the house AI and never sees your tiles.'
      : 'Standard double-six · 7 tiles each · match either open end · draw if stuck · lowest pips wins a blocked board. Play credits pride only — not playing for cash. Your opponent is Ezmerelda, the house AI — no fake people at this table.';
    newGame();
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (!$('domHand')) return;
    $('domModeClassic').addEventListener('click', () => setMode('classic')); $('domModeFives').addEventListener('click', () => setMode('fives'));
    $('domNew').addEventListener('click', () => {
      if (!over && board.length && !window.confirm('Restart dominoes? The current hand is dealt again from a fresh shuffle.')) return;
      newGame();
    });
    $('domPause').addEventListener('click', () => setPaused(!paused));
    $('domResume').addEventListener('click', () => setPaused(false));
    $('domStop').addEventListener('click', stopGame);
    window.EzCheckin?.start({ onBreak: () => setPaused(true), isBusy: () => document.body.dataset.view !== 'room' });
    $('domLeft').addEventListener('click', () => selected && play(selected, 'left'));
    $('domRight').addEventListener('click', () => selected && play(selected, 'right'));
    $('domDraw').addEventListener('click', () => {
      if (over || paused) return;
      if (mode === 'fives') return fivesDrawTap();
      if (boneyard.length) { hand.push(boneyard.pop()); say(EZ.draw); render(); finishIfDone(); }
      else { status('You pass. Ezmerelda plays.'); queueAi(500); }
    });
    newGame();
  });
})();
