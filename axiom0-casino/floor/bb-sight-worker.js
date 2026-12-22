/* Finds body points in one small frame at a time, off the main thread. Each frame is dropped as soon as it is measured.
 * This file is served with a policy that lets it reach this site only, so a picture has nowhere to go. */
/* global importScripts, exports */
self.exports = {}; let pose = null;
self.onmessage = async ({ data }) => {
  if (data.frame) { let points = null; const t0 = performance.now(); try { points = pose?.detectForVideo(data.frame, data.at).landmarks[0] ?? null; } catch (e) { self.postMessage({ failed: String(e.message || e) }); } finally { data.frame.close(); } self.postMessage({ at: data.at, points: points && points.map(({ x, y, visibility }) => ({ x, y, visibility })), ms: performance.now() - t0 }); return; }
  if (data.load) try {
    importScripts('./sight/vision.js'); const { PoseLandmarker } = exports;
    pose = await PoseLandmarker.createFromOptions({ wasmLoaderPath: new URL('./sight/vision_wasm_internal.js', self.location).href, wasmBinaryPath: new URL('./sight/vision_wasm_internal.wasm', self.location).href }, { baseOptions: { modelAssetPath: new URL('./sight/pose-lite.task', self.location).href, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 });
    self.postMessage({ ready: true });
  } catch (e) { self.postMessage({ failed: String(e.message || e) }); }
};
