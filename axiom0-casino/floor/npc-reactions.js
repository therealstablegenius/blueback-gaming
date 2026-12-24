/* NPC reactions: a recorded sample visit from npc_vision.py. For a live view, run python npc_vision.py --panel on your own computer. */
let SAMPLE = [];
const STATES = { idle: "Nobody is around", bored: "Alone for a while", greeting: "Welcoming someone", engaged: "Someone is here",
  curious: "Noticed something", wary: "Someone came close", startled: "Sudden movement", farewell: "Everyone left" };
const $ = (id) => document.getElementById(id), cards = new Map();
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
let clock = { t: 0, at: 0, running: false };
const now = () => clock.t + (clock.running ? (performance.now() - clock.at) / 1000 : 0);
const stamp = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

function card(name) {
  if (cards.has(name)) return cards.get(name);
  if (!cards.size) $("cast").replaceChildren();
  const c = { root: el("article", "npc"), time: el("span", "time"), now: el("p", "now"), why: el("p", "why"), bar: el("i"),
    says: el("p", "says"), dot: el("i"), look: el("span"), comfort: el("span"), meter: el("meter"), cells: {}, since: 0, hold: 0 };
  const top = el("div", "top"), hold = el("div", "hold"), list = el("ul", "states"), foot = el("div", "foot"), gaze = el("div", "gaze"), facts = el("div");
  top.append(el("h2", "", name), c.time); hold.append(c.bar);
  for (const s in STATES) list.append(c.cells[s] = el("li", "", s));
  c.meter.setAttribute("aria-label", name + " comfort"); gaze.setAttribute("aria-hidden", "true"); gaze.append(c.dot);
  c.look.style.display = "block"; facts.append(c.look, c.comfort, c.meter); foot.append(gaze, facts);
  c.root.append(top, c.now, c.why, hold, list, c.says, foot); $("cast").append(c.root); cards.set(name, c); return c;
}
function draw(n) {
  const c = card(n.npc);
  c.since = n.since; c.hold = n.hold;
  c.root.className = "npc " + n.state; c.now.textContent = n.state; c.why.textContent = STATES[n.state] || "";
  for (const s in c.cells) {
    c.cells[s].className = s === n.state ? "is" : s === n.previous ? "was" : "";
    s === n.state ? c.cells[s].setAttribute("aria-current", "true") : c.cells[s].removeAttribute("aria-current");
  }
  c.says.textContent = n.line ? "\u201c" + n.line + "\u201d" : "Hasn\u2019t spoken yet"; c.says.classList.toggle("old", !n.speaking);
  c.dot.hidden = !n.look_at;
  if (n.look_at) { c.dot.style.left = n.look_at[0] * 100 + "%"; c.dot.style.top = n.look_at[1] * 100 + "%"; }
  c.look.textContent = !n.look_at ? "Not looking at anything" : "Looking " + (n.look_at[0] < .36 ? "left" : n.look_at[0] > .64 ? "right" : "center") + " of the camera view";
  c.meter.value = n.comfort; c.comfort.textContent = "Comfort " + Math.round(n.comfort * 100) + "%";
}
function log(r) {
  $("log").querySelector(".none")?.remove();
  const li = el("li");
  li.append(el("span", "t", stamp(r.t)), el("span", "who", r.npc), el("span", "", r.previous + " \u2192 " + r.state), el("span", "said", r.line));
  $("log").prepend(li); while ($("log").children.length > 60) $("log").lastChild.remove();
}
function receive(m) {
  if (m.type === "npc_reaction") return log(m);
  if (m.type !== "npc_status") return;
  clock = { t: m.t, at: performance.now(), running: true };
  $("people").textContent = m.people; $("seeing").textContent = m.seeing.join(", ") || "nothing";
  m.npcs.forEach(draw); return m.mode;
}
setInterval(() => { for (const c of cards.values()) {
  const s = Math.max(0, now() - c.since); c.time.textContent = "for " + stamp(s);
  c.bar.style.transform = "scaleX(" + (c.hold ? Math.max(0, 1 - s / c.hold) : 0) + ")";
} }, 100);

function status(text, cls, note) {
  $("linkText").textContent = text; $("link").className = "link " + cls; document.body.classList.toggle("offline", !cls);
  $("note").hidden = !note; if (note) $("note").replaceChildren(...note);
}
const code = (t) => el("code", "", t);
function sample() {
  const items = SAMPLE; let i = 0, t = 0, last = performance.now(), paused = false;
  status("Sample visit", "sample", ["This is a recorded sample, not your camera. For your own live view, run ", code("python npc_vision.py --panel"), " on your computer."]);
  $("pause").hidden = false;
  $("pause").onclick = () => { paused = !paused; $("pause").textContent = paused ? "Play" : "Pause"; clock = { t, at: performance.now(), running: !paused }; };
  setInterval(() => { const n = performance.now(); if (!paused) t += (n - last) / 1000; last = n;
    while (i < items.length && items[i].t <= t) receive(items[i++]);
    if (i >= items.length) { i = 0; t = 0; $("log").replaceChildren(); } }, 50);
}
fetch("npc-reactions-sample.json").then((r) => r.json()).then((s) => { SAMPLE = s; sample(); }).catch(() => status("Sample unavailable", "", ["The recorded sample could not load."]));
