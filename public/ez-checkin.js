'use strict';
/**
 * Ezmerelda's table-side check-ins — the hostess making her rounds.
 *
 * Every few minutes of play she stops by with one question at a time:
 * "Need a drink?", "How are you feeling?", "How's your night going?"
 * After a real, settled win she says "Keep winning!" — never after a
 * loss, a push or a partial return (no loss-disguised-as-win cheers).
 * An answer like "ready for a break" or "calling it a night" pauses the
 * game through the page's own pause hook. Drinks are virtual, on the
 * house, and never cost credits. Play credits only, nothing redeemable.
 *
 * Usage: EzCheckin.start({ onBreak, isBusy, firstDelay, every })
 *        EzCheckin.win()      after a settled net win
 *        EzCheckin.now()      show the next check-in right away
 * textContent-only rendering; styles live in /ez-checkin.css (CSP-safe).
 */
(function () {
  const ROUNDS = [
    {
      ask: 'Need a drink, darling? It\u2019s on the house.',
      answers: [
        ['Sparkling water', 'One sparkling water with lime, coming right up. Stay hydrated, sugar.'],
        ['Soda', 'One ice-cold soda, on the house. Enjoy.'],
        ['Coffee', 'Fresh coffee, black as my evening gown. Coming right up.'],
        ['Mocktail', 'One Blueback mocktail, extra cherry. You have taste.'],
        ['I\u2019m good', 'Alright, I\u2019ll check back later. Just wave if you need me.'],
      ],
    },
    {
      ask: 'How are you feeling tonight?',
      answers: [
        ['Feeling great', 'That\u2019s what I like to hear. You look good at this table.'],
        ['Doing okay', 'Okay is a fine place to be. Holler if you need anything.'],
        ['Ready for a break', 'Take all the time you need. I paused your game \u2014 it\u2019ll be right here.', 'break'],
      ],
    },
    {
      ask: 'How\u2019s your night going?',
      answers: [
        ['Having fun', 'Good. That\u2019s the whole point. Play credits, real smiles.'],
        ['It\u2019s alright', 'Alright beats boring. Want me to bring you something?'],
        ['Calling it a night', 'Goodnight, darling. I paused everything \u2014 come back any time.', 'break'],
      ],
    },
  ];
  const WIN_LINES = ['Keep winning, darling!', 'Look at you. Keep winning!', 'Keep winning \u2014 I like your style.'];
  let opts = {}, timer = 0, round = 0, card = null, toast = 0, started = false;

  function css() {
    if (document.getElementById('ez-checkin-css') || document.querySelector('link[href*="ez-checkin.css"]')) return;
    const link = document.createElement('link');
    link.id = 'ez-checkin-css'; link.rel = 'stylesheet'; link.href = window.EzCheckinCss || '/ez-checkin.css';
    document.head.append(link);
  }
  function speak(text) {
    try {
      if (window.Axiom0Floor && !window.Axiom0Floor.isSafeLine(text)) return; // floor guardrails
      if (window.EzmereldaVoice) window.EzmereldaVoice.speak(text);
      else window.BBAudio?.speak(text);
    } catch {}
  }
  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function close() { if (card) { card.remove(); card = null; } }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(show, ms ?? opts.every ?? 360000);
  }
  function frame(kicker) {
    close(); css();
    card = el('aside', null, 'ez-checkin');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Ezmerelda checking in');
    const head = el('div', null, 'ez-checkin-head');
    head.append(el('span', 'E', 'ez-checkin-badge'), el('strong', kicker));
    const x = el('button', '\u00d7', 'ez-checkin-close');
    x.type = 'button'; x.setAttribute('aria-label', 'Dismiss Ezmerelda');
    x.onclick = () => { close(); schedule(); };
    head.append(x);
    card.append(head);
    document.body.append(card);
    return card;
  }
  function show(pick) {
    if (typeof pick !== 'number' && (document.hidden || opts.isBusy?.())) return schedule(20000);
    if (typeof pick === 'number') round = pick;
    const r = ROUNDS[round % ROUNDS.length]; round++;
    const box = frame('EZMERELDA \u00b7 CHECKING IN');
    const line = el('p', r.ask, 'ez-checkin-line');
    const row = el('div', null, 'ez-checkin-answers');
    for (const [label, reply, action] of r.answers) {
      const b = el('button', label, 'ez-checkin-answer');
      b.type = 'button';
      b.onclick = () => {
        line.textContent = reply; row.remove(); speak(reply);
        if (action === 'break') opts.onBreak?.();
        setTimeout(close, 6000); schedule();
      };
      row.append(b);
    }
    box.append(line, row);
    speak(r.ask);
    row.querySelector('button')?.focus({ preventScroll: true });
  }
  function win() {
    const text = WIN_LINES[Math.floor(Math.random() * WIN_LINES.length)];
    if (card && card.querySelector('.ez-checkin-answers')) return; // never interrupt a question
    const box = frame('EZMERELDA');
    box.classList.add('ez-checkin-win');
    box.append(el('p', text, 'ez-checkin-line'));
    speak(text);
    clearTimeout(toast); toast = setTimeout(close, 5000);
  }
  function start(o = {}) {
    opts = o;
    if (started) return; started = true;
    const q = new URLSearchParams(location.search);
    schedule(q.get('ez') === 'checkin' ? 2500 : (o.firstDelay ?? 150000));
  }
  window.EzCheckin = { start, win, now: () => schedule(0), ask: (i) => { clearTimeout(timer); show(i); }, get open() { return !!card; }, close, rounds: ROUNDS, winLines: WIN_LINES };
})();
