// London only. Timers follow active simulation seconds. No persistent upgrades.
export function moonCycle() {
  let burst = 0, scent = 0, rest = 0, held = false;
  return {
    get burst() { return burst; },
    get pursuit() { return scent > 0; },
    get label() {
      if (burst > 0) return 'WOLF RUN · ' + Math.ceil(burst) + 's';
      if (scent > 0) return 'SCENT EXPOSED · ' + Math.ceil(scent) + 's';
      return rest > 0 ? 'RECOVER · ' + Math.ceil(rest) + 's' : 'HOWL READY · SPRINT';
    },
    tick(dt, sprint, eligible) {
      burst = Math.max(0, burst - dt);
      scent = Math.max(0, scent - dt);
      rest = Math.max(0, rest - dt);
      const start = eligible && sprint && !held && rest === 0;
      held = sprint;
      if (start) { burst = 4; scent = 10; rest = 18; }
      return start;
    }
  };
}

// The two voices drift apart as the call falls away. Route through the game's mute bus.
export function call(audio, bell = false) {
  const c = audio.ctx;
  if (!c || !audio.master || audio.muted || c.state !== 'running') return;
  for (const [ratio, volume] of (bell ? [[1,.13],[2.01,.06],[2.68,.04],[4.07,.018]] : [[1,.085],[1.987,.029]])) {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    const end = t + (bell ? 3.6 : 1.55);
    o.frequency.setValueAtTime((bell ? 165 : 193) * ratio,t);
    if (!bell) {
      o.frequency.exponentialRampToValueAtTime(381 * ratio,t+.32);
      o.frequency.linearRampToValueAtTime(346 * ratio,t+.95);
      o.frequency.exponentialRampToValueAtTime(218 * ratio,end);
    }
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volume,t+(bell ? .012 : .26));
    g.gain.exponentialRampToValueAtTime(.0001,end);
    o.connect(g); g.connect(audio.master); o.start(t); o.stop(end);
  }
}

// Curved, tapering talons in camera space. One shared geometry and material.
export function talons(T, camera, reduced) {
  const root = new T.Group(), points = [], faces = [], colors = [];
  const sides = 8;
  for (let j=0;j<=12;j++) {
    const u=j/12, r=.0003+.017*(1-u)**.75;
    for (let i=0;i<sides;i++) {
      const a=i*Math.PI*2/sides, k=points.length/3, n=k+(i===sides-1 ? 1-sides : 1);
      const shade = .12 + .8*u**2 + .09*Math.cos(3*a);
      colors.push(shade*.83,shade*.79,shade);
      points.push(Math.cos(a)*r,.115*u-.052*u*u+Math.sin(a)*r,-.145*u);
      if(j) faces.push(k-sides,k,n,n,n-sides,k-sides);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces); geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({vertexColors:true,emissive:0x140e1f,roughness:.32,metalness:.3,side:T.DoubleSide});
  for (const side of [-1,1]) for(let i=0;i<4;i++) {
    const claw = new T.Mesh(geo,mat);
    claw.position.set(side*(.085+.034*i),-.175-.006*i,-.19);
    claw.rotation.y=side*(.18-.075*i);
    claw.scale.setScalar([.88,1,.96,.78][i]);
    root.add(claw);
  }
  root.visible=false; camera.add(root);
  return (remaining) => {
    root.visible=remaining>0;
    if (!root.visible) return;
    const f = reduced ? 1 : Math.min(1,(4-remaining)*4,remaining*3);
    root.position.y = -.16*(1-f);
    const zoom = Math.tan(camera.fov * Math.PI / 360) / Math.tan(75 * Math.PI / 360);
    root.scale.set(zoom * Math.min(1.8,camera.aspect/.92),zoom,1);
  };
}
