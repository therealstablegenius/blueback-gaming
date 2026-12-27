/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Local-first 9-level backdrop & anchor visualizer.
 */

import * as THREE from './vendor/three.module.js';
import { getLevelConfig } from './kc_levels_9.js';

export function createLevelBackdropRig(scene) {
  const groundGeo = new THREE.PlaneGeometry(120, 120, 24, 24);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x202528,
    roughness: 0.85,
    metalness: 0.15,
    wireframe: false,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const anchorGeo = new THREE.OctahedronGeometry(0.24, 0);
  const anchorMat = new THREE.MeshBasicMaterial({ color: 0x6ef3c5, wireframe: true });
  const anchorNode = new THREE.Mesh(anchorGeo, anchorMat);
  scene.add(anchorNode);

  function applyLevel(levelNumber) {
    const cfg = getLevelConfig(levelNumber);
    scene.background = new THREE.Color(cfg.bgSky);
    scene.fog = new THREE.FogExp2(cfg.bgSky, cfg.fogDensity);

    const baseTint = new THREE.Color(cfg.bgSky).offsetHSL(0, -0.1, 0.08);
    groundMat.color.copy(baseTint);
    groundMat.roughness = Math.max(0.22, Math.min(0.95, 1.15 - cfg.surfaceGrip));

    anchorNode.position.set(cfg.anchorOffset.x, cfg.anchorOffset.y, cfg.anchorOffset.z);
    return cfg;
  }

  function dispose() {
    groundGeo.dispose();
    groundMat.dispose();
    anchorGeo.dispose();
    anchorMat.dispose();
  }

  return { applyLevel, anchorNode, dispose };
}
