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
  let hand = [], aiHand = [], boneyard = [], board = [], selected = null, over = false, paused = false, aiDue = false;
  const EZ = {
    start: 'Dominoes, darling? I deal fair and flirt unfair. Your move — make it pretty.',
    play: ['Oh, bold. I like a player who commits.', 'Mm, noted. Watch my hands, not my smile.', 'Cute. My turn to be trouble.'],
    ai: ['There. Try to keep up, handsome.', 'I warned you I was naughty at this table.', 'Your move, sugar. No pressure.'],
    draw: 'Drawing from the boneyard? Desperate looks good on you.',
    win: 'You beat me. I demand a rematch and a compliment.',
    lose: 'House wins, honey. The Oriole saw it all — no hard feelings.',
    blocked: 'Blocked board. Even I cannot charm a tile into fitting.',
  };
  function tileEl(tile, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dom-tile ' + (cls || '');
    b.setAttribute('aria-label', 'domino ' + tile[0] + ' ' + tile[1]);
    [tile[0], tile[1]].forEach((n, i) => {
      if (i) { const d = document.createElement('span'); d.className = 'dom-div'; b.appendChild(d); }
      const half = document.createElement('span'); half.className = 'dom-half';
      for (let p = 0; p < n; p++) { const dot = document.createElement('span'); dot.className = 'dom-pip'; half.appendChild(dot); }
      if (!n) half.textContent = '·';
      b.appendChild(half);
    });
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function say(line) { $('domEz').textContent = line;
    if(document.body.dataset.room==='dominoes'&&document.body.dataset.view==='room')window.BBAudio?.speak(line,line===EZ.win?'won':line===EZ.lose?'lost':line===EZ.blocked?'tie':line===EZ.start?'dominoes':EZ.ai.includes(line)?'turn':''); }
  function status(t) { $('domStatus').textContent = t; }
  function render() {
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
    $('domNew').textContent = over ? 'Play again' : 'Restart';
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
    status('Game stopped. Tap Play again for a fresh shuffle.');
    render();
  }
  function aiTurn() {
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
    const deck = shuffle(buildSet());
    hand = deck.slice(0, 7); aiHand = deck.slice(7, 14); boneyard = deck.slice(14);
    board = []; selected = null; over = false; paused = false; aiDue = false;
    say(EZ.start); status('Your move — tap a tile.');
    render();
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (!$('domHand')) return;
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
      if (boneyard.length) { hand.push(boneyard.pop()); say(EZ.draw); render(); finishIfDone(); }
      else { status('You pass. Ezmerelda plays.'); queueAi(500); }
    });
    newGame();
  });
})();
