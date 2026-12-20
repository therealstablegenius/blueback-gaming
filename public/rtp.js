'use strict';
(async () => {
  const box = document.getElementById('machines');
  const NAMES = { royale: ['Blueback Royale', 'The flagship · 3 reels · 1 line · WILD substitutes'], classic: ['Classic 777', '3 reels · 1 line · 10× sevens special award'], single: ['Five Reels', '5 reels · 1 center line · WILD substitutes'], five: ['Five Reels · Five Lines', '5 reels · 5 lines · WILD substitutes'] };
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  try {
    const r = await fetch('/game-rules', { cache: 'no-store' }), d = await r.json();
    box.replaceChildren();
    for (const id of ['royale', 'classic', 'single', 'five']) {
      const rules = d.rules[id], math = d.math[id]; if (!rules || !math) continue;
      const card = el('article', 'machine' + (id === 'royale' ? ' flagship' : ''));
      const head = el('div', 'mhead');
      const t = el('div'); t.append(el('h2', null, NAMES[id][0]), el('p', 'sub', NAMES[id][1]));
      const big = el('div', 'rtp'); big.append(el('b', null, (math.rtp * 100).toFixed(2) + '%'), el('small', null, 'exact RTP'));
      head.append(t, big); card.append(head);
      const facts = el('dl', 'facts');
      for (const [k, v] of [['Exact fraction', `${BigInt(math.numerator).toLocaleString()} ÷ ${BigInt(math.denominator).toLocaleString()} credits per credit-cycle`], ['Hit rate (any win)', (math.lineHitRate * 100).toFixed(2) + '% of lines'], ['Outcomes enumerated', BigInt(math.denominator).toLocaleString() + ' weighted'], ['Where each credit goes', d.operationalRates ? `${(math.rtp * 100).toFixed(2)} back to players on average · ${d.progressiveRate} to the progressive pool · ${d.operationalRates[id]} to operations` : '—'], ['Rules hash (on your receipts)', d.rulesHashes[id]]]) { facts.append(el('dt', null, k), el('dd', k.startsWith('Rules') ? 'mono' : null, v)); }
      card.append(facts);
      const tab = el('table', 'pay'); const hr = el('tr'); hr.append(el('th', null, 'Symbol'), el('th', null, 'Stops per reel'), el('th', null, '3 in a row'), ...(rules.cols > 3 ? [el('th', null, '4'), el('th', null, '5')] : []));
      tab.append(hr);
      for (const s of rules.symbols) { const tr = el('tr'); tr.append(el('td', null, s.id === 'TENX7' ? '10× 7' : s.id), el('td', null, `${s.weight} of ${rules.reelStrips[0].length}`), el('td', null, s.payout3 + '×'), ...(rules.cols > 3 ? [el('td', null, s.payout4 + '×'), el('td', null, s.payout5 + '×')] : [])); tab.append(tr); }
      card.append(tab);
      if (id === 'classic') card.append(el('p', 'sub', 'Classic 777 also feeds a 1% progressive pool paid on three 10× sevens; the pool is published live on the cabinet.'));
      box.append(card);
    }
    const oc = el('article', 'machine'); const h = el('div', 'mhead'); const t = el('div'); t.append(el('h2', null, 'Oracle Classic (3D casino floor)'), el('p', 'sub', 'Settled through the AXIOM0 verdict contract on the 3D floor'));
    const big = el('div', 'rtp'); big.append(el('b', null, '93.74%'), el('small', null, 'exact RTP, enumerated')); h.append(t, big); oc.append(h); box.append(oc);
  } catch { box.replaceChildren(el('p', null, 'The live rules could not be loaded. Try again in a moment.')); }
})();
