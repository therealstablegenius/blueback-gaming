// IN THE MARGIN — boot + screen routing.
import { AudioEngine } from "./audio.js";
import { initLibrary, showScreen } from "./library.js";
import { loadSave, storeSave } from "./save.js";
import { startExpedition } from "./expedition.js";
import { narrate } from "./narration.js";
import { initMusic } from "./music.js";
import { EXPEDITIONS } from "./expeditions.js";
import { sideBoard } from "./margin-side.js";

const audio = new AudioEngine();
audio.muted = !!loadSave().muted;

let mission = null;

function refreshLibrary() {
  initLibrary({
    audio,
    onPlayMountain: (m) => {
      showScreen("game");
      audio.ensure();
      if (mission) mission.dispose();
      mission = startExpedition({
        audio,
        startSector: m.rangeSector || 1,
        onExit: () => { showScreen("library"); refreshLibrary(); },
        onSummit: () => { /* board refreshes on return to Library */ },
      });
    },
  });
  sideBoard(EXPEDITIONS, (side) => {
    showScreen("game"); audio.ensure(); if (window.__stopNarrate) window.__stopNarrate();
    if (mission) mission.dispose();
    mission = startExpedition({ audio, startSector: side.sector, side });
  });
  const mb = document.getElementById("btn-mute");
  if (mb) mb.textContent = audio.muted ? "🔇" : "🔊";
}

document.getElementById("btn-mute").addEventListener("click", () => {
  audio.ensure();
  audio.setMuted(!audio.muted);
  const s = loadSave(); s.muted = audio.muted; storeSave(s);
  document.getElementById("btn-mute").textContent = audio.muted ? "🔇" : "🔊";
});
document.getElementById("btn-quit").addEventListener("click", () => {
  if (mission) { mission.dispose(); mission = null; }
  showScreen("library"); refreshLibrary();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") document.getElementById("btn-mute").click();
});

refreshLibrary();
showScreen("library");
initMusic();
narrate("intro"); // Ziggy opens the story; if the browser wants a first touch first, the clip waits for it
