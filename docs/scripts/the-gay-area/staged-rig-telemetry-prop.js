/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Module: Diagnostic/prop telemetry overlay for the conditioning rig.
 */

export function createRigTelemetryProp(canvas, { attribution = 'STAGED_GENERATED' } = {}) {
  const ctx = canvas.getContext('2d');

  function draw({ timeSec = 0, meltdownIndex = 0.5, activeCue = null }) {
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#070c0e';
    ctx.fillRect(0, 0, w, h);

    const tension = Math.min(1, 0.35 + meltdownIndex * 0.65 + Math.sin(timeSec * 3.2) * 0.05);
    const speculumLock = meltdownIndex > 0.4 ? 'LOCKED' : 'STANDBY';
    const accent = meltdownIndex > 0.78 ? '#ff6b8b' : '#6ef3c5';

    ctx.strokeStyle = '#25443d';
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = accent;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`RIG TELEMETRY // ${attribution}`, 22, 34);

    ctx.fillStyle = '#b9d8ce';
    ctx.font = '12px monospace';
    ctx.fillText(`SPECULUM: ${speculumLock}   CHAIN LOAD: ${(tension * 100).toFixed(1)}%`, 22, 58);

    // Tension bar
    ctx.fillStyle = '#152524';
    ctx.fillRect(22, 72, w - 44, 14);
    ctx.fillStyle = accent;
    ctx.fillRect(22, 72, (w - 44) * tension, 14);

    if (activeCue) {
      ctx.fillStyle = '#8fb8aa';
      ctx.fillText(`CUE ${activeCue.cueId} [${activeCue.register}] PAN ${activeCue.pan.toFixed(2)}`, 22, 112);
    }
  }

  return { draw };
}
