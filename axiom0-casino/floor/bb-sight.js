/**
 * The camera itself, for any game whose characters can see. Off until start() is called from a button the player pressed.
 * Video only, never the microphone. Stops for good when you call stop(), the tab is hidden, the page closes or the camera
 * is unplugged; it never starts again by itself. Frames are measured on this device and dropped. See bb-camera.js for the
 * other camera panel, which reads only light and colour.
 */
export const canSee = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.Worker && window.createImageBitmap);
export class Eyes {
  /** video: a <video> on the page, so the player always sees what the game sees. onPose(seconds, points|null, aspect). onStop(message). */
  constructor(video, { onPose, onStop, onState = () => {} }) { Object.assign(this, { video, onPose, onStop, onState }); this.run = 0; this.stream = this.worker = null; this.ms = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) this.stop('The camera stopped because you left the tab.'); }); addEventListener('pagehide', () => this.stop('')); }
  get on() { return !!this.stream; }
  get busy() { return this.run > 0; }
  async start() {
    if (this.busy) return; if (!canSee()) return this.onStop('This browser can\u2019t share a camera with the game.'); const run = this.run = performance.now() + 1, mine = () => this.run === run;
    try {
      this.onState('asking'); const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
      if (!mine()) return s.getTracks().forEach((q) => q.stop()); this.stream = s; s.getVideoTracks().forEach((q) => q.addEventListener('ended', () => mine() && this.stop('The camera was unplugged or turned off.'))); this.video.srcObject = s; this.video.muted = true; this.onState('loading'); await this.video.play();
      const w = this.worker = new Worker('./bb-sight-worker.js'); await new Promise((ok, no) => { this.quit = no; w.onerror = () => no(Error('worker')); w.onmessage = ({ data }) => (data.ready ? ok() : no(Error(data.failed))); w.postMessage({ load: true }); }); if (!mine()) return;
      let bad = 0; w.onerror = () => mine() && this.stop('Seeing failed, so the camera stopped.'); w.onmessage = ({ data }) => { if (!mine()) return; if (data.failed) { if (++bad > 5) this.stop('Seeing failed, so the camera stopped.'); return; } this.ms = data.ms; this.onPose(data.at / 1000, data.points, this.video.videoWidth / this.video.videoHeight || 4 / 3); this.timer = setTimeout(() => this.look(mine), Math.max(50, data.ms * 0.6)); }; // slow devices look less often
      this.onState('seeing'); this.look(mine);
    } catch (e) { if (mine()) this.stop({ NotAllowedError: 'You said no, so the camera is off. The mall works the same without it.', NotFoundError: 'No camera found.', NotReadableError: 'Another app is using the camera.' }[e.name] || 'The camera couldn\u2019t start. The mall works the same without it.'); }
  }
  async look(mine) { if (!mine()) return; const v = this.video, again = () => { this.timer = setTimeout(() => this.look(mine), 200); }; if (v.readyState < 2 || !v.videoWidth) return again(); let frame; try { frame = await createImageBitmap(v, { resizeWidth: 320, resizeHeight: Math.round(320 * v.videoHeight / v.videoWidth) }); } catch { return again(); } if (!mine()) return frame.close(); this.worker.postMessage({ frame, at: Math.round(performance.now()) }, [frame]); }
  stop(message = '') { if (!this.busy) return; this.run = 0; clearTimeout(this.timer); this.stream?.getTracks().forEach((q) => q.stop()); this.stream = null; this.video.srcObject = null; this.worker?.terminate(); this.worker = null; this.quit?.(Error('stopped')); this.quit = null; this.onStop(message); }
}
