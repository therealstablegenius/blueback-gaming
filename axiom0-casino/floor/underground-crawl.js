// Winding squeeze tunnel with forced crawl posture for THE UNDERGROUND's crawl and squeeze segments. Rules: forced crawl in underground-core.js.
import * as THREE from './three.module.js';

export function createCaveCrawlspace(scene) {
  const crawlGroup = new THREE.Group();

  // 1. Tight Winding Squeeze Path
  const squeezePoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1.5, -0.3, -8),
    new THREE.Vector3(-1.2, -0.5, -16),
    new THREE.Vector3(0.8, -0.2, -24),
    new THREE.Vector3(0, 0, -32)
  ];
  const squeezeCurve = new THREE.CatmullRomCurve3(squeezePoints);

  // 2. Narrow Craggy Rock Tunnel (Low Ceiling = Forces Crawl)
  const tunnelRadius = 1.35; // Tight enough that standing (height 1.8) won't fit
  const tubeGeo = new THREE.TubeGeometry(squeezeCurve, 72, tunnelRadius, 14, false);

  const posAttr = tubeGeo.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    vertex.fromBufferAttribute(posAttr, i);
    // Flatten the bottom slightly for a crawlable floor and jagged ceiling
    const crag = Math.sin(vertex.x * 2.5) * Math.cos(vertex.z * 2.5) * 0.22;
    vertex.x += crag;
    vertex.y += crag * 0.8;
    posAttr.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  tubeGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x262322,
    roughness: 0.95,
    metalness: 0.05,
    side: THREE.BackSide
  });
  const tunnelMesh = new THREE.Mesh(tubeGeo, rockMat);
  crawlGroup.add(tunnelMesh);

  // 3. Loose Pebbles & Mud Floor Details Inside the Squeeze
  const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x3b3735, roughness: 0.9 });
  for (let i = 0; i < 45; i++) {
    const t = Math.random();
    const pt = squeezeCurve.getPointAt(t);
    const pebble = new THREE.Mesh(pebbleGeo, pebbleMat);
    pebble.position.set(
      pt.x + (Math.random() - 0.5) * 1.4,
      pt.y - tunnelRadius + 0.15,
      pt.z
    );
    pebble.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    crawlGroup.add(pebble);
  }

  scene.add(crawlGroup);

  // 4. Crawl State & Controller Logic
  const state = {
    isCrawling: false,
    forcedCrawl: false,
    standingHeight: 1.75,
    crawlHeight: 0.55,
    currentHeight: 1.75,
    crawlSpeedMultiplier: 0.45, // Slower movement while belly-crawling
    crawlBobTimer: 0
  };

  // Check if player is inside the tight squeeze bounding zone
  const tunnelBounds = new THREE.Box3().setFromObject(tunnelMesh);

  function update(deltaTime, playerMesh, camera, moveInputActive = false) {
    // Detect if player is inside the narrow cave squeeze
    const insideTunnel = tunnelBounds.containsPoint(playerMesh.position);
    state.forcedCrawl = insideTunnel;
    state.isCrawling = state.forcedCrawl;

    // Smoothly lower or raise player height & scale
    const targetHeight = state.isCrawling ? state.crawlHeight : state.standingHeight;
    state.currentHeight += (targetHeight - state.currentHeight) * 8.0 * deltaTime;

    // Compress player capsule/mesh vertically to match crawl posture
    const heightRatio = state.currentHeight / state.standingHeight;
    playerMesh.scale.set(1.0, heightRatio, state.isCrawling ? 1.35 : 1.0);

    // Claustrophobic crawling head-bob & rock-scrape sway
    let crawlSwayX = 0;
    let crawlBobY = 0;
    if (state.isCrawling && moveInputActive) {
      state.crawlBobTimer += deltaTime * 9.0;
      crawlSwayX = Math.sin(state.crawlBobTimer) * 0.08;
      crawlBobY = Math.abs(Math.cos(state.crawlBobTimer)) * 0.05;
    }

    // Position third-person/first-person camera low behind the crawling player
    if (camera) {
      const camOffsetZ = state.isCrawling ? 2.2 : 4.5;
      const camOffsetY = state.currentHeight + (state.isCrawling ? 0.35 : 1.1);
      camera.position.lerp(
        new THREE.Vector3(
          playerMesh.position.x + crawlSwayX,
          playerMesh.position.y + camOffsetY + crawlBobY,
          playerMesh.position.z + camOffsetZ
        ),
        10.0 * deltaTime
      );
      camera.lookAt(
        playerMesh.position.x,
        playerMesh.position.y + state.currentHeight * 0.8,
        playerMesh.position.z - 3.0
      );
    }

    return {
      isCrawling: state.isCrawling,
      speedMultiplier: state.isCrawling ? state.crawlSpeedMultiplier : 1.0
    };
  }

  return {
    mesh: crawlGroup,
    squeezeCurve,
    state,
    update
  };
}
