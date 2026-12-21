// The AFROTRON promo screen — Howard's own film on a gold-framed jumbotron bolted to the
// tower on the east side of the arrival plaza, facing the walk to the Sanctum. It loops silently when you are near (big screens only;
// phones show the poster until tapped). Click or tap it for sound; click again to mute.
// Volume follows distance. It pauses when you walk away or leave the world.
import * as THREE from './three.module.js';

export const PROMO = { x: 13.3, z: 25, y: 9, rot: -Math.PI / 2, src: '/media/afrotron-promo.mp4', poster: '/media/afrotron-promo.webp' };

export function buildPromoScreen(scene, { LOW = false } = {}) {
  const root = new THREE.Group(); root.position.set(PROMO.x, 0, PROMO.z); root.rotation.y = PROMO.rot;   // faces west, onto the plaza
  scene.add(root);
  const W = 9.6, H = 5.4, Y = PROMO.y;
  const gold = new THREE.MeshStandardMaterial({ color: 0xc99a3e, metalness: .9, roughness: .28 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x07060b, metalness: .7, roughness: .35 });
  // Gold brackets into the tower face, with obelisk finials at the top corners.
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(.25, .25, .9), gold); br.position.set(sx * (W / 2 - .6), Y + sy * (H / 2 - .5), -.6); root.add(br);
  }
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.ConeGeometry(.3, 1.1, 4), gold); cap.position.set(s * (W / 2 + .1), Y + H / 2 + .8, -.1); root.add(cap); }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + .5, H + .5, .3), ink); frame.position.set(0, Y, -.18); root.add(frame);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(W + .3, H + .3)), new THREE.LineBasicMaterial({ color: new THREE.Color(1, .74, .3).multiplyScalar(2.2), toneMapped: false }));
  edge.position.set(0, Y, .001); root.add(edge);

  const poster = new THREE.TextureLoader().load(PROMO.poster); poster.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: poster, toneMapped: false }); mat.color.setScalar(.92);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); screen.position.set(0, Y, 0); root.add(screen);

  // Name plate under the screen.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#07060b'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#d9a74a'; g.lineWidth = 4; g.strokeRect(6, 6, 1012, 116);
  g.fillStyle = '#ffd98a'; g.font = '700 46px "Futura","Avenir Next","Century Gothic",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('AFROTRON · BLUEBACK GAMING', 512, 52); g.fillStyle = '#9fe8d8'; g.font = '500 26px system-ui,sans-serif'; g.fillText('Tap the screen for sound', 512, 98);
  const plateTex = new THREE.CanvasTexture(c); plateTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .1), new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false }));
  plate.position.set(0, Y - H / 2 - .75, .02); root.add(plate);
  const glow = new THREE.PointLight(0x9fd8ff, 8, 16, 1.8); glow.position.set(0, Y, 3); root.add(glow);

  const hit = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ visible: false })); hit.position.copy(screen.position); hit.userData = { kind: 'promo' }; root.add(hit);

  /* ---------- the film ---------- */
  const video = document.createElement('video');
  video.src = PROMO.src; video.poster = PROMO.poster; video.loop = true; video.muted = true; video.playsInline = true; video.preload = 'none';
  video.setAttribute('playsinline', ''); video.crossOrigin = 'anonymous';
  let vtex = null, wantSound = false, started = false;
  function attach() { if (!vtex) { vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace; } mat.map = vtex; mat.needsUpdate = true; }
  video.addEventListener('playing', attach);
  function play() { started = true; video.play().catch(() => { /* blocked until a tap; poster stays */ }); }
  function pause() { if (!video.paused) video.pause(); }
  /** Click / tap: start the film with sound, or toggle its sound. Returns a line for the hint. */
  function toggleSound() {
    wantSound = !wantSound || video.paused;
    video.muted = !wantSound; play();
    return wantSound ? 'AFROTRON promo — sound on. Tap the screen again to mute.' : 'Promo muted.';
  }
  const pos = new THREE.Vector3();
  function update(camera, active) {
    root.getWorldPosition(pos); pos.y = Y;
    const d = camera.position.distanceTo(pos);
    if (!active || d > 95) { pause(); return; }
    if (video.paused && (wantSound || (!LOW && d < 70))) play();
    if (wantSound) video.volume = Math.max(0, Math.min(1, 1 - (d - 12) / 55));
  }
  function mute() { wantSound = false; video.muted = true; }
  function stop() { pause(); }
  return { root, hit, video, toggleSound, mute, update, stop, footprint: [], get started() { return started; } };
}
