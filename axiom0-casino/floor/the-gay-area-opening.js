/**
 * THE GAY AREA — the opening. The author's order, 2026-12-27: "This video
 * will start the game." Before the introduction and Level 1, the game
 * presents the author's own public-record footage — Howard Rice, then a
 * deputy city clerk, reading Ordinance 190902 into the record at the
 * Finance, Governance and Public Safety Committee, November 6, 2019
 * (data of record: OPENING in ./the-gay-area-core.js).
 *
 * The handoff discipline is the game's own: the opening is skippable like
 * every capture, with a visible Skip control in the chrome; the video's
 * ending hands off the same way; and a video that cannot play at all (the
 * recording is HEVC, and not every browser carries HEVC) hands off too —
 * the opening never traps the player and never touches game state, because
 * the story engine has not started yet when it runs. The static page
 * carries the chrome (caption, Skip) but NO video element: the element is
 * created here, only when the opening actually plays — the same
 * load-nothing-on-skip shape as the ward scenes.
 */
import { OPENING } from './the-gay-area-core.js';

export function playOpening() {
  return new Promise((resolve) => {
    const wrap = document.getElementById('opening');
    const stage = document.getElementById('opening-stage');
    const skipBtn = document.getElementById('opening-skip');
    const soundBtn = document.getElementById('opening-sound');
    const playBtn = document.getElementById('opening-play');
    if (!wrap || !stage || !skipBtn) { resolve(); return; }

    let done = false;
    const video = document.createElement('video');
    video.src = OPENING.file;
    video.playsInline = true;
    video.preload = 'auto';
    video.style.cssText = 'width:100%;max-height:72vh;display:block;background:#000;border:10px solid #1a1a1a;box-shadow:0 0 80px rgba(255,255,255,.08);';
    stage.replaceChildren(video);

    function finish() {
      if (done) return; done = true;
      try { video.pause(); } catch { /* already stopped */ }
      video.remove();
      wrap.style.display = 'none';
      resolve();
    }

    skipBtn.addEventListener('click', finish, { once: true });
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish); // unplayable here (e.g. no HEVC) — hand off, never trap
    video.addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); });
    if (soundBtn) soundBtn.addEventListener('click', () => { video.muted = false; soundBtn.hidden = true; video.play().catch(() => {}); });
    if (playBtn) playBtn.addEventListener('click', () => { playBtn.hidden = true; if (soundBtn) soundBtn.hidden = true; video.muted = false; video.play().catch(() => {}); });

    wrap.style.display = 'flex';
    /* Autoplay with the reading's own sound first; where the browser
     * refuses sound before a first interaction, fall back to muted
     * playback with a Sound control — the footage still starts the game,
     * and the voice is one tap away. If even muted playback is refused,
     * the Play control carries the same footage on the player's own tap. */
    const attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(() => {
      video.muted = true;
      if (soundBtn) soundBtn.hidden = false;
      video.play().catch(() => { if (playBtn) playBtn.hidden = false; });
    });
  });
}
