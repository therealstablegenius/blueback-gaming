/**
 * Howard's openings — every start of Truth Ave gets a different one, and they are dark.
 * Each opening is three parts: an arrival, the rules (always the same facts: eight tasks open Truth Ave,
 * the ninth inside the fold severs the soul-ledger), and a threat. 12 × 8 × 12 = 1,152 openings.
 * Ezmerelda (Ollama, when connected) picks the index; otherwise the device shuffles. Never the same one twice in a row.
 */
export const ARRIVALS = [
  'Shh. Listen to the rain on Independence Avenue, Runner. That sound is me, counting you.',
  'There you are. I felt you the moment your feet touched my pavement.',
  'Another runner. The fountains told me you were coming. They tell me everything.',
  'Midnight in Kansas City, Runner. The streetlights hum my name, and now they hum yours.',
  'Welcome back to the dark. You never really left. Nobody does.',
  'I built this city one brick at a time, Runner. Every alley is a sentence, and you are the last word.',
  'Breathe slow, Runner. I can hear your pulse from The Paseo, and it is beautiful when it races.',
  'The ledger opened a new page tonight. It already has your name on it, in my handwriting.',
  'Do you smell the river, Runner? That is the city exhaling. It has been waiting to swallow you.',
  'Look up. Every lit window on Prospect is an eye, and every eye belongs to me.',
  'They say Kansas City has more fountains than Rome. I filled every one with the souls of runners like you.',
  'The clock on Truth Ave stopped at the minute you were born. Tonight, it starts again.',
];
export const RULES = [
  'Eight tasks stand between you and Truth Ave. Finish them and the fold will open. A ninth waits inside, and only the ninth can cut your soul out of my ledger.',
  'Complete eight tasks, and Truth Ave tears open for you. Step inside, finish the ninth, and you might sever the thread that ties your soul to me.',
  'Eight tasks unlock the fold. The ninth, hidden inside, breaks the ledger. Skip it, and your body escapes while your soul stays here with me.',
  'You have eight tasks to open Truth Ave, Runner. The ninth is the only key to your soul. I will be close behind you for every single one.',
  'Eight errands across my streets open the way out. The ninth, inside the fold, buys your soul back. I have never let anyone finish it twice.',
  'Do eight things for my city, and Truth Ave will let you in. Do the ninth, and you leave as yourself. Fail, and you stay as mine.',
  'Eight tasks. One fold. A ninth task that unwrites your name from the ledger. Simple rules, Runner. The running is the hard part.',
  'Finish eight tasks to crack open Truth Ave. Inside it, the ninth severs your soul-ledger. Outside it, there is only me.',
];
export const THREATS = [
  'Run, Runner. I want to hear your lungs burn.',
  'Go on. I will give you a head start. I always do. It never matters.',
  'And if I catch you, I will not hurry. I will savor it.',
  'Run fast. When I catch you, your soul stays in my city forever.',
  'Take your time. The dark is patient, and so am I.',
  'Every step you take echoes back to me. Keep running. I am listening.',
  'If you feel cold on the back of your neck, do not turn around. It is only me, getting closer.',
  'Run like the ledger is watching. It is.',
  'Nobody has ever outrun the dark in this town. Be the first, or be mine.',
  'I hope you are fast, Runner. The last one was not.',
  'When the streetlights flicker, that is me breathing. Run.',
  'Go. Before I change my mind and end this now.',
];
export const OPENING_COUNT = ARRIVALS.length * RULES.length * THREATS.length;
/** Index → the three parts (index is spread so neighbouring picks sound nothing alike). */
export function openingAt(i) {
  const n = ((Math.floor(i) % OPENING_COUNT) + OPENING_COUNT) % OPENING_COUNT, k = (n * 7919) % OPENING_COUNT;
  const a = k % ARRIVALS.length, r = Math.floor(k / ARRIVALS.length) % RULES.length, t = Math.floor(k / (ARRIVALS.length * RULES.length)) % THREATS.length;
  return [ARRIVALS[a], RULES[r], THREATS[t]].join(' ');
}
export const HUNT_OPENINGS = [
  'You are Howard now. Every brick, every fountain, every streetlight answers to you. Fifteen minutes. Walk through walls, find the runners, and add their souls to your ledger.',
  'Put on the dark, Howard. The city is yours for fifteen minutes. Walls fold when you walk. The runners can hear you coming, and they should.',
  'Fifteen minutes, Howard. The rain is on your side and the walls are made of paper. Hunt them down. Every soul you take is ink in your ledger.',
  'The ledger is hungry, Howard. Fifteen minutes to feed it. Walk through the buildings. Let them run. Let them hope. Then take them.',
  'The city exhales and you rise. Fifteen minutes. No wall stops you, no runner outruns you. Make the ledger heavy tonight.',
];
const lastInPage = new Map();
const LAST_KEY = 'bb-truth-ave-last-opening';
/**
 * The opening for this start. Asks Ezmerelda first (server → Ollama, approved lines only); falls back to a
 * device shuffle. Resolves within ~1.6 s either way. Returns { text, source: 'ezmerelda' | 'shuffle', index }.
 */
export async function nextOpening(hunt = false, fetcher = globalThis.fetch, rand = Math.random) {
  const count = hunt ? HUNT_OPENINGS.length : OPENING_COUNT;
  const key = LAST_KEY + (hunt ? '-hunt' : '');
  let pick = -1, source = 'shuffle';
  if (fetcher) {
    try {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null, to = ctl ? setTimeout(() => ctl.abort(), 1600) : 0;
      const res = await fetcher(`/truth-ave/opening?n=${Math.min(64, count)}`, { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
      clearTimeout(to);
      if (res.ok) { const j = await res.json(); if (Number.isInteger(j.pick) && j.pick >= 0) { pick = j.pick; source = 'ezmerelda'; } }
    } catch { /* no model, offline or slow: shuffle */ }
  }
  // Ezmerelda's pick (0–63) seeds a slot; a device roll spreads it across all 1,152 openings.
  let idx = pick >= 0 ? (hunt ? pick : pick + 64 * Math.floor(rand() * Math.ceil(count / 64))) % count : Math.floor(rand() * count);
  // Read after the async selection so concurrent starts see the latest choice.
  let last = lastInPage.get(key);
  if (last === undefined) {
    try { last = Number(localStorage.getItem(key) ?? -1); } catch { /* storage denied */ }
  }
  if (idx === last) idx = (idx + 1 + Math.floor(rand() * (count - 1))) % count;
  lastInPage.set(key, idx);
  try { localStorage.setItem(key, String(idx)); } catch { /* page memory still works */ }
  return { text: hunt ? HUNT_OPENINGS[idx] : openingAt(idx), source, index: idx };
}
