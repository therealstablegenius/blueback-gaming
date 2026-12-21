// AXIOM Hyper-Engine: spatial PLACEMENT for sounds a game already plays. It never creates, edits,
// schedules or filters audio content; it only routes an existing node through a PannerNode.
// Opt-in per sound. Keep narration/voice unspatialised unless the game design asks for it.
export function createSpatialAudio(context, {
  destination = context.destination, panningModel = 'equalpower', distanceModel = 'inverse',
  refDistance = 3, maxDistance = 80, rolloffFactor = 1,
} = {}) {
  const set = (node, names, legacy, values) => {
    if (node[names[0]]) names.forEach((n, i) => { node[n].value = values[i]; });
    else node[legacy]?.(...values);
  };
  return {
    /** Usage: const e = space.emitter({x,y,z}); existingSource.connect(e.input); */
    emitter(position = { x: 0, y: 0, z: 0 }, options = {}) {
      const panner = context.createPanner();
      Object.assign(panner, { panningModel, distanceModel, refDistance, maxDistance, rolloffFactor }, options);
      const move = (p) => set(panner, ['positionX', 'positionY', 'positionZ'], 'setPosition', [p.x, p.y, p.z]);
      move(position);
      panner.connect(destination);
      return { input: panner, panner, setPosition: move, dispose: () => panner.disconnect() };
    },
    /** Pass a camera whose matrixWorld is current (after rendering or updateMatrixWorld()). */
    updateListener(camera) {
      const e = camera.matrixWorld.elements, listener = context.listener;
      const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
      const forward = unit(-e[8], -e[9], -e[10]), up = unit(e[4], e[5], e[6]);
      if (listener.positionX) {
        set(listener, ['positionX', 'positionY', 'positionZ'], null, [e[12], e[13], e[14]]);
        set(listener, ['forwardX', 'forwardY', 'forwardZ'], null, forward);
        set(listener, ['upX', 'upY', 'upZ'], null, up);
      } else {
        listener.setPosition(e[12], e[13], e[14]);
        listener.setOrientation(...forward, ...up);
      }
    },
  };
}
