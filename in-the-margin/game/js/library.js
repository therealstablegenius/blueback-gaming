// IN THE MARGIN — Library hub: mission board, Guru gate, finale Ledger page.
import { MOUNTAINS, WORKING_NAMES_NOTE, mountainState, isFinaleUnlocked } from "./mountains.js";
import { loadSave, storeSave } from "./save.js";
import { loadRecords, formatTime } from "./timetrial.js";

export function drawGuru(canvas) {
  const c = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);
  // halo of candle-light
  const g = c.createRadialGradient(W/2, 120, 10, W/2, 130, 170);
  g.addColorStop(0, "rgba(255,190,90,.5)"); g.addColorStop(1, "rgba(255,190,90,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // robe — seated figure, deep indigo with gold trim
  c.fillStyle = "#1d1a33";
  c.beginPath();
  c.moveTo(W/2, 108);
  c.bezierCurveTo(W/2 - 88, 150, W/2 - 96, 250, W/2 - 104, H - 12);
  c.lineTo(W/2 + 104, H - 12);
  c.bezierCurveTo(W/2 + 96, 250, W/2 + 88, 150, W/2, 108);
  c.fill();
  c.strokeStyle = "#c9a227"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(W/2 - 20, 118); c.lineTo(W/2, H - 16); c.lineTo(W/2 + 20, 118); c.stroke();
  // head + grey-streaked beard — the Keeper, wise and still
  c.fillStyle = "#5a4030";
  c.beginPath(); c.arc(W/2, 84, 30, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#cfc8bd";
  c.beginPath();
  c.moveTo(W/2 - 24, 92); c.quadraticCurveTo(W/2, 168, W/2 + 24, 92);
  c.quadraticCurveTo(W/2, 118, W/2 - 24, 92); c.fill();
  // gold circlet
  c.strokeStyle = "#c9a227"; c.lineWidth = 4;
  c.beginPath(); c.arc(W/2, 80, 31, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  // the Ledger on his lap
  c.fillStyle = "#3d2c12"; c.strokeStyle = "#c9a227"; c.lineWidth = 2;
  c.fillRect(W/2 - 52, H - 96, 104, 66); c.strokeRect(W/2 - 52, H - 96, 104, 66);
  c.fillStyle = "#d8c49a"; c.font = "11px Courier New"; c.textAlign = "center";
  c.fillText("THE LEDGER", W/2, H - 58);
}

const GURU_LINES = [
  "The margin is not yet yours to write in. Eight mountains stand between your soul and this page — climb them, and the Ledger will open.",
  "I keep every soul that was ever written small. Yours is here. It waits — patient as stone. Finish the eight, and come back to me.",
  "No one writes in my margin unready. The mountains will teach your hands first. Go — and climb honestly.",
];

export function initLibrary({ audio, onPlayMountain }) {
  const save = loadSave();
  // 3-Peak Traverse leaderboard (top-5 personal records)
  {
    const recs = loadRecords();
    const box = document.getElementById("leaderboard");
    const list = document.getElementById("leaderboard-list");
    if (box && list) {
      box.hidden = recs.length === 0;
      list.innerHTML = recs.map(r =>
        `<li><b>${formatTime(r.total)}</b> — Fouta ${formatTime(r.splits.FOUTA)} · Nimba ${formatTime(r.splits.NIMBA)} · Loma ${formatTime(r.splits.LOMA)}</li>`
      ).join("");
    }
  }
  const board = document.getElementById("mission-board");
  document.getElementById("working-names-note").textContent = WORKING_NAMES_NOTE;
  board.innerHTML = "";
  for (const m of MOUNTAINS) {
    const state = mountainState(m, save.climbed);
    const card = document.createElement("button");
    card.type = "button"; card.className = "card"; card.dataset.state = state;
    card.innerHTML =
      (state === "climbed" ? '<span class="stamp">CLIMBED ✒</span>' : "") +
      `<h3><span class="num">${m.n}.</span> ${m.name}</h3>` +
      `<p class="modes mono">${m.modes.join(" · ").toUpperCase()}</p>` +
      `<p class="tag">${m.tagline}</p>` +
      `<span class="state mono">${stateLabel(state, m)}</span>`;
    card.addEventListener("click", () => { audio.ensure(); audio.blip(520, .06, "sine", .05); onCard(m, state); });
    board.appendChild(card);
  }
  function stateLabel(state, m) {
    switch (state) {
      case "climbed": return "CLIMBED — STAMPED IN THE MARGIN";
      case "open": return "OPEN — BEGIN THE ASCENT";
      case "sealed": return "SEALED — CLIMB THE EIGHT FIRST";
      case "unsealed": return "UNSEALED — THE LEDGER WAITS";
      default: return "EXPEDITION NOT YET CHARTED";
    }
  }
  function onCard(m, state) {
    if (m.finale) {
      if (state === "unsealed") showFinale(false);
      else showGuru();
      return;
    }
    if (state === "open" || state === "climbed") { onPlayMountain(m); return; }
    showGuru("uncharted");
  }

  // ---- Guru gate ----
  const modal = document.getElementById("guru-modal");
  function showGuru(kind) {
    let key;
    if (kind === "uncharted") {
      document.getElementById("guru-line").textContent =
        "That expedition is not yet charted. Even I cannot send you where the page is still blank. Begin with Mt Truth — the First Ascent teaches the hands.";
      key = "guru-uncharted";
    } else {
      const i = Math.floor(Math.random() * GURU_LINES.length);
      document.getElementById("guru-line").textContent = GURU_LINES[i];
      key = "guru-" + i;
    }
    modal.hidden = false;
    if (window.__narrate) window.__narrate(key); // the spoken line matches the written line
  }
  document.getElementById("btn-guru-back").addEventListener("click", () => {
    modal.hidden = true;
    if (window.__stopNarrate) window.__stopNarrate();
  });

  // ---- Finale ----
  document.getElementById("btn-test-ledger").addEventListener("click", () => showFinale(true));
  document.getElementById("btn-finale-back").addEventListener("click", () => showScreen("library"));
  document.getElementById("ledger-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("ledger-name").value.trim();
    const plea = document.getElementById("ledger-plea").value.trim();
    if (!name || !plea) { alert("Write your name, and write your plea. The margin accepts nothing half-done."); return; }
    const s = loadSave();
    s.ledger = { name, plea, date: new Date().toISOString() };
    storeSave(s);
    audio.ensure(); audio.stamp();
    document.getElementById("ledger-form").hidden = true;
    const saved = document.getElementById("ledger-saved");
    saved.hidden = false;
    document.getElementById("ledger-saved-text").textContent =
      `“${name}” — written in the margin, beside a soul that was never lost. The plea is recorded. The transcription is complete.`;
    if (window.__narrate) window.__narrate("finale-saved");
  });

  function showFinale(testPath) {
    const s = loadSave();
    const note = document.getElementById("finale-locked-note");
    if (testPath && !isFinaleUnlocked(s.climbed)) {
      note.hidden = false;
      note.textContent = "DEV/TEST PATH — opened for testing in Build 1. On the true path, this page stays sealed until all eight mountains are climbed (" + s.climbed.length + "/8 so far).";
    } else note.hidden = true;
    if (s.ledger) {
      document.getElementById("ledger-form").hidden = true;
      const saved = document.getElementById("ledger-saved");
      saved.hidden = false;
      document.getElementById("ledger-saved-text").textContent =
        `“${s.ledger.name}” — written in the margin, beside a soul that was never lost. The plea is recorded. The transcription is complete.`;
    }
    showScreen("finale");
    if (window.__narrate) window.__narrate(s.ledger ? "finale-saved" : "finale-intro");
  }

  return { refresh: () => initLibrary({ audio, onPlayMountain }) };
}

export function showScreen(which) {
  for (const id of ["library", "game", "finale"]) {
    document.getElementById("screen-" + id).classList.toggle("active", id === which);
  }
  window.scrollTo(0, 0);
}
