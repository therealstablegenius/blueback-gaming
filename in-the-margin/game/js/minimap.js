// IN THE MARGIN — Live Topographical Radar Minimap.
// IMPLEMENTED FROM HOWARD'S WRITTEN SPEC (unified-build HUD: top-right canvas,
// elevation contours, player heading cone, thermal rings, active flares,
// beacon status). Game code, written for this project. The unified file itself
// had not arrived in the workspace when this was built — see BUILD-REPORT.md.
export function createMinimap(canvas, field) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;

  // Pre-render the contour base once: sample the terrain field on a grid and
  // paint altitude bands (laterite lowlands → grass → rock → summit mist).
  const base = document.createElement("canvas");
  base.width = 240; base.height = 360;
  {
    const b = base.getContext("2d");
    const bands = [
      [0, "#3a2a18"], [120, "#4d3517"], [240, "#37452a"], [360, "#4a4438"],
      [480, "#5d5a52"], [600, "#7a766c"], [720, "#9aa0a4"],
    ];
    for (let gy = 0; gy < base.height; gy++) {
      for (let gx = 0; gx < base.width; gx++) {
        const wx = (gx / base.width) * 2400 - 1200;
        const wz = (gy / base.height) * 3600 - 1800;
        const h = field.sample(wx, wz);
        let col = bands[0][1];
        for (const [alt, c] of bands) if (h >= alt) col = c;
        // contour emphasis every ~90 m of elevation
        if (Math.abs(h % 90) < 7) col = "#c9a227";
        b.fillStyle = col;
        b.fillRect(gx, gy, 1, 1);
      }
    }
  }

  const VIEW = 620; // world units across the minimap view
  function w2mX(x, cx) { return W / 2 + ((x - cx) / VIEW) * W; }
  function w2mY(z, cz) { return H / 2 + ((z - cz) / VIEW) * H; }

  let roadLines = null; // cached from the roads network on first draw

  // Full-track view: the whole figure-8 like a track map (while driving).
  function drawTrackView({ player, roads, trafficDots, marks, run }) {
    ctx.fillStyle = "#0b0d10"; ctx.fillRect(0, 0, W, H);
    const dw = H * (2400 / 3600), dh = H, ox = (W - dw) / 2;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(base, 0, 0, base.width, base.height, ox, 0, dw, dh);
    ctx.globalAlpha = 1;
    const mx = (x) => ox + ((x + 1200) / 2400) * dw;
    const my = (z) => ((z + 1800) / 3600) * dh;
    // spurs (faint) then the Freeway itself (gold)
    ctx.strokeStyle = "rgba(200,150,90,.45)"; ctx.lineWidth = 1;
    for (const line of roadLines.spurs) {
      ctx.beginPath();
      line.forEach((p, i) => i ? ctx.lineTo(mx(p.x), my(p.z)) : ctx.moveTo(mx(p.x), my(p.z)));
      ctx.stroke();
    }
    ctx.strokeStyle = "#e8b34b"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    roadLines.loop.forEach((p, i) => i ? ctx.lineTo(mx(p.x), my(p.z)) : ctx.moveTo(mx(p.x), my(p.z)));
    ctx.closePath(); ctx.stroke();
    // village interchanges: white dots, next run checkpoint in green
    for (const v of roads.loopVillages) {
      const isNext = run && run.nextNodeId === `exit-${v.id}`;
      ctx.fillStyle = isNext ? "#4cd97b" : "#f3ead2";
      ctx.beginPath(); ctx.arc(mx(v.interchange.x), my(v.interchange.z), isNext ? 3.6 : 2.4, 0, Math.PI * 2); ctx.fill();
    }
    // traffic
    ctx.fillStyle = "#9fd8ff";
    for (const d of trafficDots || []) { ctx.beginPath(); ctx.arc(mx(d.x), my(d.z), 1.8, 0, Math.PI * 2); ctx.fill(); }
    // player
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(mx(player.pos.x), my(player.pos.z), 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0b0d10"; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = "rgba(201,162,39,.6)"; ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
    ctx.fillStyle = "rgba(230,226,216,.9)";
    ctx.font = "9px Courier New"; ctx.fillText("MANDINGO FREEWAY — TRACK MAP", 6, 12);
    if (marks && marks.relicPing) {
      ctx.fillStyle = "#ffd75e";
      const x = mx(marks.relicPing.x), y = my(marks.relicPing.z);
      ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill();
    }
  }

  return {
    draw({ player, beacons, thermals, flares, roads, driving, trafficDots, marks, run }) {
      if (roads && !roadLines) roadLines = roads.minimapPolylines();
      if (driving && roads) { drawTrackView({ player, roads, trafficDots, marks, run }); return; }
      ctx.fillStyle = "#0b0d10"; ctx.fillRect(0, 0, W, H);
      // base map, player-centred
      const sx = ((player.pos.x + 1200) / 2400) * base.width - (VIEW / 2400) * base.width / 2;
      const sy = ((player.pos.z + 1800) / 3600) * base.height - (VIEW / 3600) * base.height / 2;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(base,
        sx, sy, (VIEW / 2400) * base.width, (VIEW / 3600) * base.height,
        0, 0, W, H);
      ctx.globalAlpha = 1;

      // thermal rings (gold)
      ctx.strokeStyle = "rgba(232,155,84,.85)"; ctx.lineWidth = 1.2;
      for (const t of thermals || []) {
        const r = (t.radius / VIEW) * W;
        ctx.beginPath(); ctx.arc(w2mX(t.x, player.pos.x), w2mY(t.z, player.pos.z), r, 0, Math.PI * 2); ctx.stroke();
      }
      // beacons: red until captured, green when SYNCED
      for (const p of beacons || []) {
        ctx.fillStyle = p.captured ? "#4cd97b" : "#ff5e4d";
        ctx.beginPath(); ctx.arc(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z), 3.4, 0, Math.PI * 2); ctx.fill();
      }
      // active surveyor flares (orange)
      ctx.fillStyle = "#ff7b47";
      for (const f of flares || []) {
        if (f.life <= 0) continue;
        ctx.beginPath(); ctx.arc(w2mX(f.mesh.position.x, player.pos.x), w2mY(f.mesh.position.z, player.pos.z), 2.4, 0, Math.PI * 2); ctx.fill();
      }
      // road network overlay: spurs faint, the Mandingo Freeway in gold
      if (roadLines) {
        ctx.strokeStyle = "rgba(200,150,90,.4)"; ctx.lineWidth = 1;
        for (const line of roadLines.spurs) {
          ctx.beginPath();
          line.forEach((p, i) => i ? ctx.lineTo(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z)) : ctx.moveTo(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z)));
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(232,179,75,.9)"; ctx.lineWidth = 1.6;
        ctx.beginPath();
        roadLines.loop.forEach((p, i) => i ? ctx.lineTo(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z)) : ctx.moveTo(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z)));
        ctx.closePath(); ctx.stroke();
      }
      // skills-plus marks: relic ping (gold diamond), sensed predators (red),
      // thrown-blade tracked predator (ring)
      if (marks) {
        if (marks.relicPing) {
          const x = w2mX(marks.relicPing.x, player.pos.x), y = w2mY(marks.relicPing.z, player.pos.z);
          ctx.fillStyle = "#ffd75e";
          ctx.beginPath(); ctx.moveTo(x, y - 4.5); ctx.lineTo(x + 3.4, y); ctx.lineTo(x, y + 4.5); ctx.lineTo(x - 3.4, y); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "rgba(255,94,77,.9)";
        for (const p of marks.predators || []) {
          ctx.beginPath(); ctx.arc(w2mX(p.x, player.pos.x), w2mY(p.z, player.pos.z), 2.2, 0, Math.PI * 2); ctx.fill();
        }
        if (marks.tracked) {
          ctx.strokeStyle = "#ff5e4d"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(w2mX(marks.tracked.x, player.pos.x), w2mY(marks.tracked.z, player.pos.z), 5, 0, Math.PI * 2); ctx.stroke();
        }
      }
      // player heading cone + dot (yaw: 0 faces -Z = north/up on the map)
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.beginPath();
      ctx.moveTo(W / 2, H / 2);
      ctx.arc(W / 2, H / 2, 17, Math.atan2(fx, -fz) - 0.42, Math.atan2(fx, -fz) + 0.42);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(201,162,39,.6)"; ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
      ctx.fillStyle = "rgba(230,226,216,.85)";
      ctx.font = "9px Courier New"; ctx.fillText("TOPO RADAR", 6, 12);
    },
  };
}
