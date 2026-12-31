/**
 * ============================================================================
 * BLUEBACK GAMING — GLASS-COCKPIT TELEMETRY HUD OVERLAY · Howard Rice
 * (A glass-cockpit and mission-control style of readout; not affiliated with or endorsed by any avionics maker or space company.)
 * ============================================================================
 * Reads directly from the 48-slot Float64Array `frameSnapshot` produced by
 * AerospaceSharedOrchestrator at 240 Hz.
 */
export class AerospaceTelemetryHUD {
  constructor(container = document.body, maxWheelMomentum = 120.0) {
    this.maxWheelMomentum = maxWheelMomentum;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'blueback-aerospace-hud';
    Object.assign(this.canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '1000',
    });
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this._resize = this._resize.bind(this);
    window.addEventListener('resize', this._resize);
    this._resize();
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Renders full glass-cockpit & mission-control HUD from `frameSnapshot`
   */
  render(snap) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.clearRect(0, 0, w, h);

    // Unpack 6-DOF quaternion [qw=6, qx=7, qy=8, qz=9] -> Euler Pitch / Roll / Yaw
    const qw = snap[6], qx = snap[7], qy = snap[8], qz = snap[9];
    const sinP = 2.0 * (qw * qx - qy * qz);
    const pitchRad = Math.abs(sinP) >= 1.0 ? Math.sign(sinP) * (Math.PI * 0.5) : Math.asin(sinP);
    const rollRad = Math.atan2(2.0 * (qw * qz + qx * qy), 1.0 - 2.0 * (qx * qx + qz * qz));
    const yawRad = Math.atan2(2.0 * (qw * qy + qx * qz), 1.0 - 2.0 * (qx * qx + qy * qy));

    const altM = snap[13];
    const speedMS = snap[14];
    const mach = snap[15];
    const qBarPa = snap[16];
    const gLoad = snap[17];
    const stateHash = (snap[18] >>> 0).toString(16).toUpperCase().padStart(8, '0');
    const simTime = snap[40];

    // 1. Central Pitch & Roll Attitude Ladder
    this._drawAttitudeLadder(ctx, cx, cy, pitchRad, rollRad);

    // 2. Left Tape: Airspeed (m/s) & Mach Number; 3. Right Tape: Altitude (m) & Vertical Speed (vy). Closer in on narrow screens.
    const gap = Math.min(220, w * 0.36);
    this._drawSpeedTape(ctx, cx - gap, cy, speedMS, mach);
    this._drawAltitudeTape(ctx, cx + gap, cy, altM, snap[4]);

    // 4. Top Heading & Deterministic Ledger Bar
    this._drawTopStrip(ctx, cx, yawRad, simTime, stateHash, snap[32] > 0.5);

    // Phones: the attitude ladder, the two tapes and the heading strip only, so the controls stay clear
    if (w < 700 || h < 500) return;

    // 5. Bottom-Left flight dynamics panel (G-Load, Max-Q, Thrust)
    const thrustN = Math.hypot(snap[19], snap[20], snap[21]);
    this._drawFlightPanel(ctx, 24, h - 185, gLoad, qBarPa, thrustN);

    // 6. Bottom-Right subsystems (Reaction Wheels & Propellant Slosh)
    this._drawSubsystemPanel(
      ctx,
      w - 310,
      h - 185,
      snap[25], snap[26], snap[27], // Reaction Wheel Momentum [Hx, Hy, Hz]
      snap[28], snap[29]            // Propellant Slosh Angles [thetaX, thetaZ]
    );
  }

  _drawAttitudeLadder(ctx, cx, cy, pitchRad, rollRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);

    const pxPerDeg = 5.5;
    const pitchDeg = (pitchRad * 180.0) / Math.PI;

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.78)';
    ctx.fillStyle = 'rgba(0, 240, 255, 0.9)';
    ctx.font = '600 11px monospace';
    ctx.lineWidth = 1.5;

    for (let deg = -40; deg <= 40; deg += 5) {
      const y = (pitchDeg - deg) * pxPerDeg;
      if (Math.abs(y) > 140) continue;

      const halfSpan = deg === 0 ? 110 : deg % 10 === 0 ? 55 : 28;
      ctx.beginPath();
      if (deg < 0) ctx.setLineDash([5, 4]);
      else ctx.setLineDash([]);

      ctx.moveTo(-halfSpan, y);
      ctx.lineTo(-16, y);
      ctx.moveTo(16, y);
      ctx.lineTo(halfSpan, y);
      ctx.stroke();

      if (deg !== 0 && deg % 10 === 0) {
        ctx.fillText(`${deg}`, -halfSpan - 26, y + 4);
        ctx.fillText(`${deg}`, halfSpan + 6, y + 4);
      }
    }
    ctx.restore();

    // Fixed Aircraft / Spacecraft Boresight Reticle
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 38, cy);
    ctx.stroke();
  }

  _drawSpeedTape(ctx, x, cy, speedMS, mach) {
    ctx.fillStyle = 'rgba(8, 16, 28, 0.68)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x - 68, cy - 120, 68, 240);
    ctx.strokeRect(x - 68, cy - 120, 68, 240);

    // Current Speed Readout Box
    ctx.fillStyle = '#06111e';
    ctx.strokeStyle = '#00f0ff';
    ctx.fillRect(x - 74, cy - 16, 74, 32);
    ctx.strokeRect(x - 74, cy - 16, 74, 32);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${speedMS.toFixed(1)}`, x - 66, cy + 5);

    // Mach Badge below speed tape
    const isSupersonic = mach >= 1.0;
    ctx.fillStyle = isSupersonic ? '#ff5400' : '#00f0ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`M ${mach.toFixed(2)}`, x - 64, cy + 138);
    ctx.fillStyle = 'rgba(180, 215, 235, 0.75)';
    ctx.font = '10px monospace';
    ctx.fillText('TAS m/s', x - 64, cy - 126);
  }

  _drawAltitudeTape(ctx, x, cy, altM, vsMS) {
    ctx.fillStyle = 'rgba(8, 16, 28, 0.68)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, cy - 120, 76, 240);
    ctx.strokeRect(x, cy - 120, 76, 240);

    // Current Altitude Box
    ctx.fillStyle = '#06111e';
    ctx.strokeStyle = '#00f0ff';
    ctx.fillRect(x, cy - 16, 82, 32);
    ctx.strokeRect(x, cy - 16, 82, 32);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${Math.round(altM)}m`, x + 8, cy + 5);

    // Vertical Speed Indicator
    const vsSign = vsMS >= 0 ? '+' : '';
    ctx.fillStyle = vsMS < -15 ? '#ff5400' : '#4cc9f0';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`VS ${vsSign}${vsMS.toFixed(1)}`, x + 4, cy + 138);
    ctx.fillStyle = 'rgba(180, 215, 235, 0.75)';
    ctx.font = '10px monospace';
    ctx.fillText('ALT MSL', x + 4, cy - 126);
  }

  _drawTopStrip(ctx, cx, yawRad, simTime, stateHash, autopilotOn) {
    let hdg = ((-yawRad * 180.0) / Math.PI) % 360;
    if (hdg < 0) hdg += 360;

    ctx.fillStyle = 'rgba(8, 16, 28, 0.75)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    const sw = Math.min(420, this.width - 20);
    ctx.fillRect(cx - sw / 2, 16, sw, 34);
    ctx.strokeRect(cx - sw / 2, 16, sw, 34);

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = autopilotOn ? '#38b000' : '#ffbe0b';
    ctx.fillText(autopilotOn ? 'GNC: AUTO' : 'GNC: MANUAL', cx - 198, 37);

    ctx.fillStyle = '#ffffff';
    ctx.fillText(`HDG ${Math.round(hdg).toString().padStart(3, '0')}°`, cx - 86, 37);

    ctx.fillStyle = '#90e0ef';
    ctx.fillText(`T+${simTime.toFixed(1)}s`, cx + 10, 37);

    ctx.fillStyle = 'rgba(160, 200, 220, 0.8)';
    ctx.fillText(`#${stateHash}`, cx + 112, 37);
  }

  _drawFlightPanel(ctx, x, y, gLoad, qBarPa, thrustN) {
    ctx.fillStyle = 'rgba(8, 16, 28, 0.76)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.fillRect(x, y, 270, 160);
    ctx.strokeRect(x, y, 270, 160);

    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('FLIGHT DYNAMICS & AERO', x + 12, y + 22);

    const qKpa = qBarPa / 1000.0;
    const thrustKn = thrustN / 1000.0;

    ctx.fillStyle = '#e0fbfc';
    ctx.font = '12px monospace';
    ctx.fillText(`AXIAL G-LOAD : ${gLoad.toFixed(2)} G`, x + 12, y + 52);
    ctx.fillText(`DYN PRESS (q): ${qKpa.toFixed(2)} kPa`, x + 12, y + 76);
    ctx.fillText(`NET THRUST   : ${thrustKn.toFixed(1)} kN`, x + 12, y + 100);

    // Dynamic Pressure Bar (0 to 40 kPa scale)
    const qRatio = Math.min(1.0, qKpa / 40.0);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 12, y + 118, 244, 10);
    ctx.fillStyle = qRatio > 0.75 ? '#ff5400' : '#00f0ff';
    ctx.fillRect(x + 12, y + 118, 244 * qRatio, 10);

    ctx.fillStyle = 'rgba(180, 215, 235, 0.75)';
    ctx.font = '10px monospace';
    ctx.fillText('MAX-Q ENVELOPE (40 kPa)', x + 12, y + 144);
  }

  _drawSubsystemPanel(ctx, x, y, hx, hy, hz, sloshX, sloshZ) {
    ctx.fillStyle = 'rgba(8, 16, 28, 0.76)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.fillRect(x, y, 286, 160);
    ctx.strokeRect(x, y, 286, 160);

    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('SUBSYSTEMS: WHEELS & SLOSH', x + 12, y + 22);

    // 3-Axis Reaction Wheel Saturation Bars
    const axes = [
      { label: 'RW-X', val: hx, dy: 46 },
      { label: 'RW-Y', val: hy, dy: 70 },
      { label: 'RW-Z', val: hz, dy: 94 },
    ];

    ctx.font = '11px monospace';
    for (let i = 0; i < 3; i++) {
      const a = axes[i];
      const pct = Math.min(1.0, Math.abs(a.val) / this.maxWheelMomentum);
      ctx.fillStyle = '#e0fbfc';
      ctx.fillText(a.label, x + 12, y + a.dy + 9);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 52, y + a.dy, 110, 10);
      ctx.fillStyle = pct > 0.85 ? '#ff5400' : '#38b000';
      ctx.fillRect(x + 52, y + a.dy, 110 * pct, 10);
    }

    // Propellant Slosh Pendulum Bullseye Gauge (Right side of panel)
    const gx = x + 226;
    const gy = y + 84;
    const radius = 38;

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(gx, gy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(gx - radius, gy);
    ctx.lineTo(gx + radius, gy);
    ctx.moveTo(gx, gy - radius);
    ctx.lineTo(gx, gy + radius);
    ctx.stroke();
    // Slosh fluid mass displacement dot (clamped to +/- 30 deg)
    const maxAngle = 0.52;
    const dotX = gx + Math.max(-1, Math.min(1, sloshZ / maxAngle)) * (radius - 5);
    const dotY = gy + Math.max(-1, Math.min(1, sloshX / maxAngle)) * (radius - 5);
    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
    ctx.fill();

    const sloshDeg = (Math.hypot(sloshX, sloshZ) * 180.0) / Math.PI;
    ctx.fillStyle = 'rgba(180, 215, 235, 0.85)';
    ctx.font = '10px monospace';
    ctx.fillText(`SLOSH ${sloshDeg.toFixed(1)}°`, x + 192, y + 144);
  }

  dispose() {
    window.removeEventListener('resize', this._resize);
    this.canvas.remove();
  }
}
