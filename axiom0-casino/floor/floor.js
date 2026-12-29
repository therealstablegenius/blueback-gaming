'use strict';
/**
 * THE FLOOR — phone-first UI over the real settlement gate.
 * textContent-only rendering. No extraction mechanics: no auto-play,
 * no chase prompts, partial returns labeled net losses, limits and
 * reality checks, leaving always one tap. Ezmerelda speaks only from
 * settled records; the Oracle witnesses the export, not floor memory.
 */
(function () {
  const F = window.Axiom0Floor;
  const $ = (id) => document.getElementById(id);
  const SYMBOL_LABEL = {
    seven: '7', bell: '🔔', bar: 'BAR', cherry: '🍒', lemon: '🍋', blank: '—',
  };
  const START_BALANCE = 1000;
  const REALITY_EVERY = 20;

  let floor = null;
  let bet = 10;
  let spins = 0;
  let sessionStart = null;
  let ended = false;
  let spinning = false;
  let leaveRequested = false;
  let ezSeq = 0; // sequence guard: stale lines never land on a newer spin

  function setText(id, text) { $(id).textContent = text; }
  function shortHash(h) { return h.slice(0, 16) + '…'; }
  function delay(ms) { return new Promise((r) => setTimeout(r, ms)); }

  function renderStats() {
    setText('balance', String(floor.balance));
    const net = floor.balance - START_BALANCE;
    setText('sessionNet', (net > 0 ? '+' : '') + net);
    setText('spinCount', String(spins));
  }

  function renderOriole(result, context) {
    const card = document.querySelector('.oriole-card');
    card.classList.remove('sings', 'silent');
    if (!result) {
      setText('orioleState', 'The Oracle is watching'); setText('orioleMini', '🔮 Oracle watching');
      setText('orioleDetail', 'No spins yet. When the record verifies, it speaks. When something doesn\'t reconcile, it goes silent — and says why.');
      return;
    }
    if (result.state === 'SINGS') {
      card.classList.add('sings');
      setText('orioleState', 'The Oracle speaks'); setText('orioleMini', '🔮 Oracle speaks ✓');
      setText('orioleDetail',
        context + ': ' + result.checked.records + ' records recomputed from the export alone — ' +
        result.checked.settlements + ' settlements, final balance ' + result.checked.finalBalance +
        '. The record proves itself.');
    } else {
      card.classList.add('silent');
      setText('orioleState', 'The Oracle is silent'); setText('orioleMini', '🔮 Oracle SILENT');
      setText('orioleDetail',
        context + ' does not reconcile: ' + result.reasons.join('; ') +
        '. Silence is the alarm.');
    }
  }

  function proofStep(id, text, done) {
    setText(id, text);
    $(id).parentElement.classList.toggle('done', !!done);
  }
  function resetProof() {
    proofStep('proofCommit', 'seed hash sealed before the bet is live', false);
    proofStep('proofReveal', 'seed published; reels recomputed from it', false);
    proofStep('proofVerdict', 'checkpoint digest in, signed verdict out', false);
    proofStep('proofSettle', 'the machine cannot pay what the record doesn\'t prove', false);
  }

  function renderPaytable() {
    const wrap = $('paytable');
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    const table = document.createElement('table');
    const head = document.createElement('tr');
    ['Symbol', 'Weight /20', 'Three of a kind', 'First-two pair'].forEach((t) => {
      const th = document.createElement('th');
      th.textContent = t;
      head.appendChild(th);
    });
    table.appendChild(head);
    F.SYMBOLS.forEach((sym) => {
      const tr = document.createElement('tr');
      const cells = [
        SYMBOL_LABEL[sym] + ' (' + sym + ')',
        String(F.MACHINE.weights[sym]),
        F.MACHINE.payThree[sym] ? F.MACHINE.payThree[sym] + '×' : '—',
        F.MACHINE.payPair[sym] ? F.MACHINE.payPair[sym] + '×' : '—',
      ];
      cells.forEach((t) => {
        const td = document.createElement('td');
        td.textContent = t;
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    wrap.appendChild(table);
    const note = document.createElement('p');
    note.textContent = 'Cherry on reel 1 (no pair) returns the bet: 1×, net zero. ' +
      'Any return smaller than the bet is a net loss and is labeled one. ' + F.rtpLabel() + '.';
    wrap.appendChild(note);
  }

  function receiptValues(cost, returned) {
    const net = returned - cost;
    const kind = net > 0 ? 'Net win' : net < 0 ? (returned > 0 ? 'Partial return · net loss' : 'Net loss') : cost === 0 ? 'Free spin · no return' : 'Push · net zero';
    return { cost, returned, net, kind: cost === 0 && returned > 0 ? 'Free spin · net win' : kind };
  }
  function renderReceipt(cost, returned) {
    const r = cost === undefined ? null : receiptValues(cost, returned);
    const show = n => n.toLocaleString('en-US');
    $('receipt-kind').textContent = r ? r.kind : 'No spin recorded';
    $('receipt-cost').textContent = r ? show(r.cost) : '—';
    $('receipt-return').textContent = r ? show(r.returned) : '—';
    $('receipt-net').textContent = r ? (r.net > 0 ? '+' : r.net < 0 ? '−' : '') + show(Math.abs(r.net)) : '—';
    $('receipt-net').dataset.outcome = !r || r.net === 0 ? 'neutral' : r.net > 0 ? 'positive' : 'negative';
  }

  function newSession() {
    // The committed spin still belongs to the old floor until the gate returns.
    if (spinning) return;
    leaveRequested = false;
    if (floor) BBAudio.speak(''); // Discard the preceding session's replayable result.
    renderReceipt();
    floor = new F.CasinoFloor({ startingBalance: START_BALANCE });
    spins = 0;
    ended = false;
    spinning = false;
    sessionStart = Date.now();
    ezSeq++;
    ['reel0', 'reel1', 'reel2'].forEach((id) => setText(id, '—'));
    const net = $('netResult');
    net.className = 'net-result';
    net.textContent = 'New session: ' + START_BALANCE + ' play credits. Sandbox verdict key generated for this session only.';
    setText('ezLine', 'Welcome to the floor. I only speak from settled records — ask the record, it never flatters.');
    setText('evidenceResult', 'Nothing exported yet this session.');
    $('realityCheck').hidden = true;
    $('newSessionBtn').hidden = true;
    $('leaveBtn').hidden = false;
    $('spinBtn').disabled = false;
    resetProof();
    renderOriole(null);
    renderStats();
  }

  function endSession(reason) {
    ended = true;
    $('spinBtn').disabled = true;
    $('realityCheck').hidden = true;
    $('leaveBtn').hidden = true;
    $('newSessionBtn').hidden = false;
    const net = floor.balance - START_BALANCE;
    const mins = Math.max(1, Math.round((Date.now() - sessionStart) / 60000));
    const netEl = $('netResult');
    netEl.className = 'net-result';
    netEl.textContent = reason + ' Session closed: ' + spins + ' spins in about ' + mins +
      ' min, net ' + (net > 0 ? '+' : '') + net + ' play credits. Export the evidence below if you want the record.';
    renderOriole(F.witness(floor.exportEvidence()), 'Final session export');
  }

  function requestLeave() {
    if (ended) return;
    if (!spinning) { endSession('You left the floor.'); return; }
    // One tap closes play immediately, but do not replace the in-flight evidence.
    leaveRequested = true;
    $('leaveBtn').hidden = true;
    setText('netResult', 'Leave requested. Finishing the already committed spin before closing.');
  }

  function lossLimitReached() {
    const limit = parseInt($('lossLimit').value, 10);
    return (START_BALANCE - floor.balance) >= limit;
  }

  async function spin() {
    if (spinning || ended) return;
    if (bet > floor.balance) {
      setText('netResult', 'Bet is larger than your play-credit balance. Lower the bet or start a new session — credits are free and never for cash.');
      return;
    }
    spinning = true;
    // Stop and forget the last line before commit. Only a settlement can replace it.
    BBAudio.speak('');
    $('spinBtn').disabled = true;
    document.querySelectorAll('.chip').forEach((chip) => { chip.disabled = true; });
    const seq = ++ezSeq;
    resetProof();
    const netEl = $('netResult');
    netEl.className = 'net-result';
    try {
      // 1 COMMIT — hash shown before the outcome exists for the player.
      const commit = floor.commitSpin({ bet, clientNonce: 'floor-player' });
      proofStep('proofCommit', commit.spinId + ' · seedHash ' + shortHash(commit.seedHash) + ' · bet ' + bet + ' escrowed', true);
      renderStats();
      ['reel0', 'reel1', 'reel2'].forEach((id) => $(id).classList.add('spinning'));
      const cycleSyms = ['7', '🍒', 'BAR', '🔔', '🍋', '7'];
      let cycleI = 0;
      const cycler = setInterval(() => {
        cycleI++;
        ['reel0', 'reel1', 'reel2'].forEach((id, i) => {
          const el = $(id);
          if (el.classList.contains('spinning')) el.textContent = cycleSyms[(cycleI + i * 2) % cycleSyms.length];
        });
      }, 90);
      blip(520, 0.08);
      netEl.textContent = 'Committed. The outcome is already fixed — and provably so. Revealing…';
      await delay(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850);
      clearInterval(cycler);

      // 2-4 REVEAL -> VERDICT -> SETTLE/REFUSE, through the real gate.
      const result = floor.revealAndSettle(commit.spinId);
      spins++;
      result.reels.forEach((sym, i) => {
        const el = $('reel' + i);
        el.classList.remove('spinning');
        el.textContent = SYMBOL_LABEL[sym];
        el.className = 'reel sym-' + sym;
        blip(300 + i * 120, 0.07);
      });
      proofStep('proofReveal', 'reels ' + result.reels.join(' · ') + ' derived from the revealed seed', true);
      proofStep('proofVerdict',
        result.verdict.decision + ' · digest ' + shortHash(result.verdict.checkpointDigest) +
        ' · Ed25519 signature ' + result.verdict.signature.slice(0, 16) + '… (sandbox key)', true);

      if (result.settled) {
        const settledBet = result.record.payload.bet;
        renderReceipt(settledBet, result.payout);
        const cls = result.record.payload.classification;
        proofStep('proofSettle', 'paid ' + result.payout + ' on bet ' + settledBet + ' · balance ' + result.balance, true);
        if (cls === 'net-win') { blip(880, 0.18);
          netEl.className = 'net-result win';
          netEl.textContent = 'Net win: +' + result.net + ' play credits.';
        } else if (cls === 'push') {
          netEl.textContent = 'Push: exactly your bet back. Net zero.';
        } else if (cls === 'partial-return-net-loss') {
          netEl.className = 'net-result loss';
          netEl.textContent = 'Partial return: ' + result.payout + ' back on a ' + settledBet +
            ' bet — that is a net loss of ' + (-result.net) + ', labeled as one.';
        } else {
          netEl.className = 'net-result loss';
          netEl.textContent = 'No return. Net loss of ' + settledBet + ' play credits.';
        }
        const line = F.narrate(result.record.payload);
        if (line.spoken && seq === ezSeq) {
          setText('ezLine',line.line);
          if(!leaveRequested&&document.body.dataset.room==='floor'&&document.body.dataset.view==='room')BBAudio.speak(line.line,cls==='net-win'?'win':cls==='push'?'push':cls==='partial-return-net-loss'?'partial':'loss');
        }
      } else {
        proofStep('proofSettle', 'REFUSED: ' + result.reasons.join('; '), false);
        netEl.className = 'net-result loss';
        netEl.textContent = 'Settlement refused by the gate. The record says why; nothing was paid on an unproven spin.';
        if (seq === ezSeq) setText('ezLine', 'The gate refused that one. I narrate settled records only — and that record did not settle.');
      }
      renderStats();
      renderOriole(F.witness(floor.exportEvidence()), 'Session export');

      if (floor.frozen) {
        endSession('The floor is frozen: an evidence discrepancy is unresolved.');
        return;
      }
      if (lossLimitReached()) {
        endSession('Your session loss limit was reached, so the floor stopped — that is what the limit is for.');
        return;
      }
      if (leaveRequested) return; // The finalizer closes instead of prompting to continue.
      if (spins % REALITY_EVERY === 0) {
        const net = floor.balance - START_BALANCE;
        const mins = Math.max(1, Math.round((Date.now() - sessionStart) / 60000));
        setText('realityText',
          spins + ' spins, about ' + mins + ' min on the floor, session net ' +
          (net > 0 ? '+' : '') + net + ' play credits. Credits are not cash and never redeemable. ' +
          'Continuing is a choice, not a pull.');
        $('realityCheck').hidden = false;
        $('realityContinue').focus();
        return; // spin stays disabled until the player chooses
      }
    } catch (err) {
      netEl.className = 'net-result loss';
      netEl.textContent = 'Spin refused before commit: ' + err.message;
    } finally {
      spinning = false;
      if (leaveRequested) {
        leaveRequested = false;
        if (!ended) endSession(floor.pending.size
          ? 'You left the floor. The last commitment is unresolved; export its evidence before resetting.'
          : 'You left the floor.');
      }
      document.querySelectorAll('.chip').forEach((chip) => { chip.disabled = false; });
      if (!ended && $('realityCheck').hidden) $('spinBtn').disabled = false;
    }
  }

  function exportEvidence() {
    const exported = floor.exportEvidence();
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'axiom0-casino-evidence.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setText('evidenceResult',
      'Exported ' + exported.records.length + ' records (sandbox mode, ephemeral key). ' +
      'Checkpoint digest ' + shortHash(exported.checkpointDigest) + '.');
    return exported;
  }

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (spinning || ended) return;
      document.querySelectorAll('.chip').forEach((c) => {
        c.classList.remove('selected');
        c.removeAttribute('aria-pressed');
      });
      chip.classList.add('selected');
      chip.setAttribute('aria-pressed', 'true');
      bet = parseInt(chip.getAttribute('data-bet'), 10);
    });
  });
  $('spinBtn').addEventListener('click', spin);
  $('leaveBtn').addEventListener('click', requestLeave);
  $('newSessionBtn').addEventListener('click', newSession);
  $('realityContinue').addEventListener('click', () => {
    $('realityCheck').hidden = true;
    if (!ended) $('spinBtn').disabled = false;
  });
  $('realityLeave').addEventListener('click', () => endSession('You left the floor at the reality check.'));
  $('exportBtn').addEventListener('click', exportEvidence);
  $('verifyBtn').addEventListener('click', () => {
    const exported = floor.exportEvidence();
    const result = F.witness(exported);
    renderOriole(result, 'Session export');
    setText('evidenceResult',
      'Oracle witnessed the current export: ' + result.state + ' — ' +
      result.checked.records + ' records, ' + result.checked.settlements +
      ' settlements, final balance ' + result.checked.finalBalance +
      (result.reasons.length ? '. Reasons: ' + result.reasons.join('; ') : '.'));
  });
  $('tamperBtn').addEventListener('click', () => {
    const exported = floor.exportEvidence();
    const copy = JSON.parse(JSON.stringify(exported));
    const target = copy.records.find((r) => r.type === 'SETTLEMENT');
    if (!target) {
      setText('evidenceResult', 'Spin at least once first — then tamper with a copy of the export and watch the Oracle refuse it.');
      return;
    }
    target.payload.payout += 500;
    const result = F.witness(copy);
    renderOriole(result, 'Tampered copy (one payout raised by 500)');
    setText('evidenceResult',
      'Demonstration on a COPY: one payout quietly raised by 500. Oracle: ' + result.state +
      '. Reasons: ' + result.reasons.join('; ') +
      '. Your real session record is untouched — witness it again to hear the song.');
  });

  function blip(freq,dur){BBAudio.tone(freq,dur)}
  BBAudio.banter($('ez-hall'));BBAudio.banter($('ez-room'));
  BBAudio.bind($('hallSound'));
  BBAudio.bindVoice($('hallVoice'));
  BBAudio.bindVoice($('orioleVoice'));
  BBAudio.bind($('soundBtn'));
  BBAudio.bind($('floorAudio'));
  BBAudio.bindVoice($('floorVoice'));
  $('detailsBtn').addEventListener('click', () => {
    const on = document.body.classList.toggle('show-details');
    $('detailsBtn').setAttribute('aria-expanded', String(on));
    $('detailsBtn').textContent = on ? 'Back to game' : 'Proof & details';
  });

  setText('rtpLabel', F.rtpLabel());
  renderPaytable();
  newSession();
})();

/* Live lobby counts on every hallway door (public /casino/open): "N playing · M waiting · solo now". */
(() => {
  const doors = () => [...document.querySelectorAll('nav.arcade a[href*="game="]')];
  async function update() {
    if (document.hidden || !doors().length) return;
    try {
      const r = await fetch('/casino/open', { cache: 'no-store' }); if (!r.ok) return;
      const { counts } = await r.json();
      for (const a of doors()) {
        const g = new URL(a.href, location.href).searchParams.get('game'), c = counts.games[g]; if (!c) continue;
        let tag = a.querySelector('.live-count'); if (!tag) { tag = document.createElement('em'); tag.className = 'live-count'; a.append(tag); }
        tag.textContent = (c.playing ? `${c.playing} playing · ` : '') + (c.waiting ? `${c.waiting} waiting · ` : '') + 'solo now';
        tag.classList.toggle('hot', c.playing + c.waiting > 0);
      }
      const total = document.getElementById('hall-live'); if (total) total.textContent = `${counts.online} playing now · ${counts.tables} tables open · every room plays solo vs Ezmerelda (AI)`;
    } catch { /* offline: doors still work */ }
  }
  update(); setInterval(update, 20000);
})();
