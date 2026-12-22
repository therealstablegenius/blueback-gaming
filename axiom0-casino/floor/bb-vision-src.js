/**
 * The only code that ever sees a camera frame, running in its own worker. Bundled to vision/worker.js at build time.
 * It turns a frame into joint positions and object names, hands those back, and lets go of the frame.
 *
 * This file is served with its own security policy (src/site-assets.ts): it can reach bluebackgaming.com for its model
 * files and nothing else, so a frame has nowhere to go even if a library changed. MediaPipe is pinned to 0.10.21, a
 * version without the usage reporting later ones added. Pose and object models: Google, Apache-2.0.
 * No face recognition: joints say where a head and hands are, not whose they are.
 */
import { FilesetResolver, PoseLandmarker, ObjectDetector } from '@mediapipe/tasks-vision';
const at = (f) => new URL(f, self.location.href).href; let pose = null, things = null, last = 0;
async function start() {
  const files = { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') };
  pose = await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: at('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 });
  things = await ObjectDetector.createFromOptions(files, { baseOptions: { modelAssetPath: at('efficientdet_lite0.tflite'), delegate: 'CPU' }, runningMode: 'VIDEO', scoreThreshold: 0.45, maxResults: 8 });
}
onmessage = async (e) => {
  const m = e.data;
  if (m.kind === 'start') { try { await start(); postMessage({ kind: 'ready' }); } catch (err) { postMessage({ kind: 'failed', why: String(err?.message || err).slice(0, 200) }); } return; }
  if (m.kind !== 'frame') return;
  try {
    const t = last = Math.max(last + 1, Math.round(m.t)), found = pose.detectForVideo(m.frame, t).landmarks[0] || null;
    const objects = m.look ? things.detectForVideo(m.frame, t).detections.map((d) => ({ name: d.categories[0].categoryName, score: d.categories[0].score })) : null;
    postMessage({ kind: 'seen', t: m.t, aspect: m.frame.width / m.frame.height, joints: found && found.map((p) => ({ x: p.x, y: p.y, v: p.visibility ?? 1 })), objects });
  } catch (err) { postMessage({ kind: 'failed', why: String(err?.message || err).slice(0, 200) }); } finally { m.frame.close(); }
};
