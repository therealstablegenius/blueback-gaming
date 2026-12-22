// Spy gadget wheel and EMP shockwave for THE UNDERGROUND (UI built with DOM + style properties, no inline style attributes, so it passes the floor CSP). Rules live in GadgetBelt in underground-core.js.
import * as THREE from './three.module.js';

export function createSpyGadgetSystem(scene, playerMesh, worldTraps = []) {
  // 1. Gadget Definitions & Cooldowns
  const gadgets = [
    { id: 'emp', name: 'EMP Pulse', cooldown: 8.0, timer: 0, icon: '⚡' },
    { id: 'cloak', name: 'Cloaking Coat', cooldown: 10.0, timer: 0, duration: 4.5, icon: '🧥' },
    { id: 'lure', name: 'Sonic Lure', cooldown: 6.0, timer: 0, icon: '🔊' },
    { id: 'grapple', name: 'Grapple Watch', cooldown: 5.0, timer: 0, icon: '🪝' }
  ];

  const state = {
    selectedIndex: 0,
    wheelOpen: false,
    isCloaked: false,
    cloakTimer: 0,
    empWaveActive: false,
    empWaveRadius: 0,
    empMaxRadius: 12.0
  };

  // 2. 3D EMP Shockwave Visual Mesh
  const waveGeo = new THREE.SphereGeometry(1, 24, 24);
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.0,
    wireframe: true
  });
  const empWaveMesh = new THREE.Mesh(waveGeo, waveMat);
  empWaveMesh.visible = false;
  scene.add(empWaveMesh);

  // 3. Lightweight HTML/CSS Gadget Wheel Overlay
  const wheelUI = document.createElement('div');
  wheelUI.style.cssText = `
    position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
    width: 220px; height: 220px; border-radius: 50%;
    background: rgba(15, 20, 28, 0.85); border: 2px solid #00e5ff;
    display: none; align-items: center; justify-content: center;
    font-family: sans-serif; color: #fff; z-index: 999; user-select: none;
  `;
  document.body.appendChild(wheelUI);

  const slotAngles = [-90, 0, 90, 180]; // Top, Right, Bottom, Left
  const slotElements = gadgets.map((g, i) => {
    const slot = document.createElement('div');
    const rad = (slotAngles[i] * Math.PI) / 180;
    const x = Math.cos(rad) * 72;
    const y = Math.sin(rad) * 72;

    slot.style.cssText = `
      position: absolute; transform: translate(${x}px, ${y}px);
      width: 64px; height: 64px; border-radius: 50%;
      background: #1e2836; border: 2px solid transparent;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      font-size: 11px; text-align: center; cursor: pointer;
    `;
    const ic = document.createElement('span'); ic.style.fontSize = '20px'; ic.textContent = g.icon;
    const lb = document.createElement('span'); lb.textContent = g.name.split(' ')[0];
    slot.append(ic, lb);
    slot.onclick = () => {
      state.selectedIndex = i;
      toggleWheel(false);
    };
    wheelUI.appendChild(slot);
    return slot;
  });

  function updateWheelHighlight() {
    slotElements.forEach((el, i) => {
      const ready = gadgets[i].timer <= 0;
      el.style.borderColor = i === state.selectedIndex ? '#00e5ff' : 'transparent';
      el.style.opacity = ready ? '1.0' : '0.4';
    });
  }

  function toggleWheel(forceState) {
    state.wheelOpen = forceState !== undefined ? forceState : !state.wheelOpen;
    wheelUI.style.display = state.wheelOpen ? 'flex' : 'none';
    if (state.wheelOpen) updateWheelHighlight();
  }

  // 4. Trigger the Currently Selected Gadget
  function activateGadget() {
    const gadget = gadgets[state.selectedIndex];
    if (gadget.timer > 0) return false; // Still on cooldown

    gadget.timer = gadget.cooldown;

    if (gadget.id === 'emp') {
      // Launch expanding 3D EMP pulse
      state.empWaveActive = true;
      state.empWaveRadius = 0.5;
      empWaveMesh.position.copy(playerMesh.position);
      empWaveMesh.visible = true;

      // Disable any nearby security traps (like the Japanese Laser Grid)
      worldTraps.forEach((trap) => {
        const dist = playerMesh.position.distanceTo(trap.mesh.position);
        if (dist <= state.empMaxRadius && typeof trap.disableWithEMP === 'function') {
          trap.disableWithEMP(5.0);
        }
      });
    } else if (gadget.id === 'cloak') {
      // Turn player semi-transparent for stealth
      state.isCloaked = true;
      state.cloakTimer = gadget.duration;
      setPlayerOpacity(0.25);
    }

    updateWheelHighlight();
    return gadget.id;
  }

  function setPlayerOpacity(alpha) {
    playerMesh.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.transparent = alpha < 1.0;
        child.material.opacity = alpha;
      }
    });
  }

  // 5. Frame Update Loop
  function update(deltaTime) {
    // Tick down gadget cooldowns
    gadgets.forEach((g) => {
      if (g.timer > 0) g.timer = Math.max(0, g.timer - deltaTime);
    });

    // Animate expanding EMP shockwave
    if (state.empWaveActive) {
      state.empWaveRadius += deltaTime * 22.0;
      empWaveMesh.scale.setScalar(state.empWaveRadius);
      const progress = state.empWaveRadius / state.empMaxRadius;
      waveMat.opacity = Math.max(0, (1.0 - progress) * 0.75);

      if (state.empWaveRadius >= state.empMaxRadius) {
        state.empWaveActive = false;
        empWaveMesh.visible = false;
      }
    }

    // Handle Cloaking Coat duration
    if (state.isCloaked) {
      state.cloakTimer -= deltaTime;
      if (state.cloakTimer <= 0) {
        state.isCloaked = false;
        setPlayerOpacity(1.0);
      }
    }

    if (state.wheelOpen) updateWheelHighlight();
  }

  return {
    state,
    gadgets,
    toggleWheel,
    activateGadget,
    update
  };
}
