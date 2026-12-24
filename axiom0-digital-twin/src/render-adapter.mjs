// Moves Three.js-style objects without importing a renderer.
export { sceneEnvironment } from './environment.mjs';
/**
 * @param meshes Map or plain object from vehicle id to an object with position, rotation and visible.
 * A vehicle with unknown height is hidden. preview: true shows it at previewHeight instead, for diagnostics.
 */
export function applyVehicleTransforms(snapshot, meshes, { preview = false, previewHeight = 0 } = {}) {
  let shown = 0, hidden = 0;
  for (const v of snapshot) {
    const m = meshes instanceof Map ? meshes.get(v.id) : meshes[v.id]; if (!m) continue;
    const y = v.y ?? (preview ? previewHeight : null), ok = [v.x, y, v.z, v.heading].every(Number.isFinite);
    m.visible = ok; if (!ok) { hidden++; continue; }
    m.position.set(v.x, y, v.z); m.rotation.y = v.heading; shown++;
  }
  return { shown, hidden };
}
