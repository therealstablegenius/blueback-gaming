'use strict';
/* THE THINGS WE KEEP — the GAME LOOP (gamification revamp, Howard 2026-12-25:
   "doesn't play as a game, needs to be revamped for gamification").
   The rooms/scenes are the content; THIS is the game: objectives, hands-on
   cleaning work, Nerve (the fail state), the thing's Attention (the antagonist
   system), battery pressure, pay/grades, and the between-house shop. Pure logic
   (no DOM) so the harness can play a house as a game start-to-finish.
   Money here is IN-GAME ONLY — cleanup fees in fictional dollars. No real
   money, no gambling, anywhere in this game. */

/* Cleaning tasks per converted house. work = scrub actions (taps / hold-ticks)
   to finish the task. zone: 'danger' tasks happen inside the thing's reach —
   they feed its Attention unless Chestnut wears heavy gloves. nerve: one-time
   Nerve hit the first time the task is started (seeing the worst, up close). */
const HOUSE_TASKS = {
  1: { fee: 150, name: "Big Mama's Boa", tasks: [
    { id: 'pool', label: 'Scrub the blood pool under her chair', work: 10, zone: 'danger', nerve: 6 },
    { id: 'chair', label: 'Clean her chair — under the coil', work: 6, zone: 'danger', nerve: 8 },
    { id: 'walls', label: 'Wipe the spatter off the back wall', work: 8, zone: 'room', nerve: 3 },
    { id: 'floor', label: 'Mop the tracked floor, bucket by bucket', work: 6, zone: 'room', nerve: 0 },
    { id: 'remains', label: 'Bag what the boa left of the rats — respectfully', work: 5, zone: 'room', nerve: 5 }
  ] }
};

/* The shop / loadout. In-game money only. unlock = houses completed before the
   item appears (progression across the 13 houses). Tools are permanent;
   consumables stack in the campaign save and are used inside a house. */
const SHOP = [
  { id: 'battery', label: 'Battery Pack', price: 15, kind: 'consumable', unlock: 0, blurb: '+40 light battery, used in the house. Work in the dark is slow work, and the dark is hungry.' },
  { id: 'coffee', label: 'Thermos of Coffee', price: 10, kind: 'consumable', unlock: 0, blurb: '+25 Nerve, used in the house. A working man\'s armor, still warm.' },
  { id: 'gloves', label: 'Heavy Gloves', price: 40, kind: 'tool', unlock: 1, blurb: 'PERMANENT. Working in the thing\'s reach raises its Attention half as fast — steady, protected hands.' },
  { id: 'sedative', label: 'Vet Sedative', price: 35, kind: 'consumable', unlock: 2, blurb: 'Used in the house: the thing\'s Attention drops 30. Borrowed calm, vet-grade.' },
  { id: 'blacklight', label: 'Blacklight', price: 60, kind: 'tool', unlock: 3, blurb: 'PERMANENT. Hidden traces show: +$25 evidence bonus every house, and the worst sights cost half the Nerve — you see them coming.' }
];

function createHouseGame(taleN, opts) {
  opts = opts || {};
  const cfg = HOUSE_TASKS[taleN];
  if (!cfg) return null;
  const tools = opts.tools || {};
  const S = {
    tale: taleN, fee: cfg.fee,
    tasks: cfg.tasks.map(t => ({ ...t, done: 0, started: false })),
    nerve: 100, attention: Math.min(60, (opts.baselineAttention || 0)), battery: 100,
    truths: 0, actions: 0, attentionPeak: 0, lastAct: null,
    struck: 0, over: null, results: null
  };
  const totalWork = () => S.tasks.reduce((a, t) => a + t.work, 0);
  const doneWork = () => S.tasks.reduce((a, t) => a + t.done, 0);
  const cleanPct = () => Math.round(100 * doneWork() / totalWork());
  function nerveHit(n, why) {
    if (tools.blacklight && (why === 'task' )) n = Math.ceil(n / 2);
    S.nerve = Math.max(0, S.nerve - n);
    if (S.nerve <= 0 && !S.over) endHouse('fled');
  }
  function attention(n) {
    S.attention = Math.max(0, Math.min(100, S.attention + n));
    S.attentionPeak = Math.max(S.attentionPeak, S.attention);
  }
  /* One scrub action on a task. Returns events for the page/3D/audio layers. */
  function work(taskId) {
    if (S.over) return out([]);
    const t = S.tasks.find(x => x.id === taskId); if (!t || t.done >= t.work) return out([]);
    const ev = ['work'];
    S.actions++; S.lastAct = 'work';
    if (!t.started) { t.started = true; if (t.nerve) { nerveHit(t.nerve, 'task'); ev.push('nerve-hit'); } }
    const dark = S.battery <= 0;
    t.done = Math.min(t.work, t.done + (dark ? 0.5 : 1));
    if (dark) ev.push('dark-work');
    if (t.zone === 'danger') attention(tools.gloves ? 1 : 2);
    else attention(-0.4);
    drainBattery(1);
    if (t.done >= t.work) { ev.push('task-done'); S.nerve = Math.min(100, S.nerve + 4); }
    antagonist(ev);
    return out(ev);
  }
  /* The thing acts on its thresholds after player actions and room events. */
  function antagonist(ev) {
    if (S.over) return;
    if (S.attention >= 100) {
      S.struck++;
      if (S.lastAct === 'hold-steady') { ev.push('strike-dodged'); attention(-60); nerveHit(4, 'strike'); }
      else { ev.push('strike'); attention(-45); nerveHit(18, 'strike'); }
      S.lastAct = null;
    } else if (S.attention >= 75) ev.push('thing-advances');
    else if (S.attention >= 50) ev.push('thing-watches');
  }
  function drainBattery(n) { S.battery = Math.max(0, S.battery - n); }
  /* Room/scene events feed the loop (the scene stays the content; this is the game reading it). */
  function onRoomEvent(kind) {
    if (S.over) return out([]);
    const ev = [];
    if (kind === 'face-reveal') { nerveHit(10, 'sight'); ev.push('nerve-hit'); }
    if (kind === 'replay-strike') { nerveHit(12, 'sight'); ev.push('nerve-hit'); }
    if (kind === 'flinch') { attention(15); S.lastAct = 'flinch'; }
    if (kind === 'hold-steady') { S.lastAct = 'hold-steady';
      if (S.attention >= 90) { S.struck++; ev.push('strike-dodged'); S.attention = 40; S.attentionPeak = Math.max(S.attentionPeak, 100); nerveHit(4, 'strike'); }
      else attention(-10); }
    if (kind === 'truth') { S.truths = Math.min(3, S.truths + 1); S.nerve = Math.min(100, S.nerve + 3); }
    if (kind === 'touch-kill') attention(8);
    antagonist(ev);
    return out(ev);
  }
  /* Step to the doorway: breathe. Nerve back, Attention down, battery/time spent. */
  function doorway() {
    if (S.over) return out([]);
    S.actions++; S.lastAct = 'doorway';
    S.nerve = Math.min(100, S.nerve + 6); attention(-6); drainBattery(2);
    return out(['doorway']);
  }
  function useItem(id, stock) {
    if (S.over || !stock || !stock[id]) return out([]);
    const ev = ['used-' + id];
    if (id === 'battery') S.battery = Math.min(100, S.battery + 40);
    if (id === 'coffee') S.nerve = Math.min(100, S.nerve + 25);
    if (id === 'sedative') attention(-30);
    S.actions++;
    return out(ev);
  }
  function objectives() {
    return [
      { id: 'secure', label: 'Secure the room — earn the boa\'s truth (deal with the thing)', done: S.truths >= 3 ? true : secured() },
      { id: 'document', label: 'Document what happened — find the 3 truths', done: S.truths >= 3, note: S.truths + ' of 3' },
      { id: 'clean', label: 'CLEAN the room to 100% — that\'s the job', done: cleanPct() >= 100, note: cleanPct() + '%' },
      { id: 'decide', label: 'Decide the thing\'s fate — KEEP / LEAVE / DESTROY', done: !!S.over && S.over !== 'fled' && S.over !== 'left' }
    ];
  }
  function secured() { return S.truths >= 1 && S.attention < 70; }
  function climaxReady() { return !S.over && S.truths >= 3 && cleanPct() >= 100; }
  function grade() {
    if (S.over === 'fled') return 'Fled';
    const c = cleanPct();
    if (c >= 100 && S.truths >= 3 && S.nerve >= 50) return 'S';
    if (c >= 90 && S.truths >= 3) return 'A';
    if (c >= 70) return 'B';
    if (c >= 50) return 'C';
    if (c > 0) return 'D';
    return 'D';
  }
  function endHouse(how) {
    if (S.over) return S.results;
    S.over = how; // 'decided' | 'left' | 'fled'
    let pay = 0;
    if (how === 'decided') {
      pay = Math.round(S.fee * cleanPct() / 100) + S.truths * 25
        + (S.attentionPeak >= 75 ? 40 : S.attentionPeak >= 50 ? 20 : 0)
        + (tools.blacklight ? 25 : 0);
    } else if (how === 'left') {
      pay = Math.round(S.fee * cleanPct() / 100 * 0.5);
    }
    const score = how === 'fled' ? 0 : cleanPct() * 2 + S.truths * 50 + Math.round(S.nerve / 2) + (how === 'decided' ? 100 : 0);
    S.results = { how, clean: cleanPct(), truths: S.truths, nerve: Math.round(S.nerve), attentionPeak: Math.round(S.attentionPeak),
      actions: S.actions, pay, score, grade: grade(), struck: S.struck };
    return S.results;
  }
  function decide() { return endHouse('decided'); }
  function leaveEarly() { return endHouse('left'); }
  function flee() { return endHouse('fled'); }
  function out(events) {
    return { events, clean: cleanPct(), nerve: Math.round(S.nerve), attention: Math.round(S.attention), battery: Math.round(S.battery),
      truths: S.truths, objectives: objectives(), climax: climaxReady(), over: S.over,
      tasks: S.tasks.map(t => ({ id: t.id, label: t.label, done: Math.floor(t.done), work: t.work, complete: t.done >= t.work, zone: t.zone })) };
  }
  function snapshot() { return JSON.parse(JSON.stringify({ ...S, tasks: S.tasks.map(t => ({ ...t })) })); }
  return { work, onRoomEvent, doorway, useItem, objectives, climaxReady, decide, leaveEarly, flee, snapshot,
    get state() { return out([]); } };
}

/* Endings, re-keyed (Howard revamp): score + kept + fled, not kept alone.
   Called without campaign data, the original kept-count behavior is preserved
   (the anthology harness plays it that way). */
function endingForRevamp(kept, camp) {
  const fled = (camp && camp.fled) || 0, score = camp && typeof camp.score === 'number' ? camp.score : null;
  if (kept >= 8) return 'the-house-keeps-you';
  if (kept >= 4 && fled >= 2) return 'the-house-keeps-you'; // what he ran from followed him home
  if (kept >= 4 && score !== null && score < 900) return 'the-house-keeps-you'; // a sloppy, haunted man is easy to keep
  if (kept >= 4) return 'the-shelf';
  if (fled >= 2) return 'the-shelf'; // he kept his fear instead — it sits on the shelf like family
  return 'clean-hands';
}

if (typeof window !== 'undefined') window.TWK_GAME = { createHouseGame, HOUSE_TASKS, SHOP, endingForRevamp };
if (typeof module !== 'undefined') module.exports = { createHouseGame, HOUSE_TASKS, SHOP, endingForRevamp };
