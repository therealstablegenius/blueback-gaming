import {THREE as T, HumanScaleCameraRig, HumanScaleHangarScene, CameraToggleController,
  WingmanFormationController, CaveSectorGenerator, createTransformingCraft} from '../../public/the-don/DonWorldModules.js';
import {newRun, changeDomain, rescue, step} from './course.js';
import {CommsManager} from './comms.js';
import {RankCardManager} from './rank.js';

const $ = id => document.getElementById(id);
const set = (id, text) => {
  if ($(id).textContent !== String(text)) $(id).textContent = text;
};
function failure(text) {
  $('failure').hidden = false;
  $('failure').textContent = text;
  $('hud').hidden = true;
}
function main() {
  const reduced = matchMedia('(pointer: coarse), (max-width: 700px)').matches;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const options = {reduced, reducedMotion:motion.matches};
  const canvas = $('world'), scene = new T.Scene(), camera = new T.PerspectiveCamera(62,1,.1,1200);
  const renderer = new T.WebGLRenderer({canvas, antialias:!reduced, powerPreference:'high-performance'});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.26;
  scene.background = new T.Color(0x142533);
  scene.fog = new T.Fog(0x142533, 18, 176);
  const sky = new T.HemisphereLight(0xe4f4ff,0x66748b,2.05);
  const rim = new T.DirectionalLight(0xffe2b2,2.3);
  rim.position.set(18,28,-23);
  const fill = new T.DirectionalLight(0x8acfef,1.12);
  fill.position.set(-16,9,14);
  scene.add(sky,rim,fill);
  const hangar = new HumanScaleHangarScene(scene,options);
  const cave = new CaveSectorGenerator(scene,{...options,startZ:48,segmentCount:8,spacing:52,amplitude:11,centerY:6.5,rise:2.5});
  const gates = cave.checkpoints;
  const craft = createTransformingCraft(options), vehicle = craft.mesh;
  scene.add(vehicle);
  // The launch end stays open. Panel the back of the bay behind the staged craft.
  const shutter = new T.Mesh(new T.PlaneGeometry(32,14,1,1),new T.MeshStandardMaterial({color:0x364f65,roughness:.7}));
  shutter.position.set(0,7,21.98);
  shutter.rotation.y = Math.PI;
  hangar.group.add(shutter);
  const slats = new T.InstancedMesh(new T.BoxGeometry(32,.09,.12),new T.MeshStandardMaterial({color:0x182a35}),24);
  for (let i=0;i<24;i++) slats.setMatrixAt(i,new T.Matrix4().makeTranslation(0,i*.58,21.91));
  hangar.group.add(slats);
  const gear = new T.Group();
  const tire = new T.MeshStandardMaterial({color:0x0a1118,roughness:.87});
  const axle = new T.MeshStandardMaterial({color:0xa0b7ce,roughness:.38,metalness:.45});
  const cylinder = new T.CylinderGeometry(1,1,1,reduced?12:20);
  for (const [x,z] of [[0,-2.85],[-1.23,1.62],[1.23,1.62]]) {
    const wheel = new T.Mesh(cylinder,tire);
    wheel.scale.set(.29,.21,.29);
    wheel.position.set(x,-1.06,z);
    wheel.rotation.z = Math.PI/2;
    const hub = new T.Mesh(cylinder,axle);
    hub.scale.set(.145,.24,.145);
    hub.rotation.z = Math.PI/2;
    hub.position.copy(wheel.position);
    const strut = new T.Mesh(cylinder,axle);
    strut.scale.set(.064,1.04,.064);
    strut.position.set(x,-.54,z);
    gear.add(wheel,hub,strut);
  }
  vehicle.add(gear);
  const wing = new WingmanFormationController(scene,options);
  const lamps = CaveSectorGenerator.attachVehicleHeadlights(vehicle,{nose:3});
  const rig = new HumanScaleCameraRig(camera,options);
  const comms = new CommsManager(), rank = new RankCardManager(reset);
  const keys = new Set(), pointers = new Map();
  let s, phase, flyWithDon = true, lights = true, last = 0, showTouch = reduced;
  let hero = true, dirty = true, warned = false, caveCall = false, speedCall = false;
  const hint = $('hint').textContent;
  const motes = new T.BufferGeometry();
  const dust = new Float32Array((reduced ? 210 : 650) * 3);
  for (let n=0;n<dust.length;n+=3) {
    dust[n] = 24 * Math.sin(n*89.87);
    dust[n+1] = 24 * (.5+.5*Math.sin(n*11.57));
    dust[n+2] = -(n*.823%100);
  }
  motes.setAttribute('position',new T.BufferAttribute(dust,3));
  const bubbles = new T.Points(motes,new T.PointsMaterial({size:.085,opacity:.45,
    color:0xa8e9ff,transparent:true,depthWrite:false}));
  scene.add(bubbles);
  for (const gate of gates) $('progress').append(document.createElement('i'));
  const controls = new CameraToggleController(rig, '#btn-view', {
    enabled:()=>phase !== 'complete',
    onChange:mode=>{
      hero = false;
      set('btn-view',mode === 'chase' ? 'Chase view' : 'Cockpit view');
      dirty = true;
    }
  });
  motion.addEventListener?.('change', () => {
    wing.reducedMotion = rig.reducedMotion = cave.reducedMotion = motion.matches;
    dirty = true;
  });
  // Grounding for both vehicles without shadow-map passes on phones.
  function shadow() {
    const g = new T.CircleGeometry(1,32).rotateX(-Math.PI/2);
    const colors = new Float32Array(g.attributes.position.count * 4);
    colors[3] = .83;
    g.setAttribute('color',new T.BufferAttribute(colors,4));
    const obj = new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true, transparent:true, depthWrite:false}));
    scene.add(obj);
    return obj;
  }
  const shade = shadow(), leadShade = shadow();
  function placeShade(o,mesh,visible) {
    o.visible = visible;
    o.position.set(mesh.position.x,.024,mesh.position.z);
    o.material.opacity = Math.min(1,1.7 / Math.max(1,mesh.position.y));
    o.scale.set(3.7,1,5.4);
  }
  const radio = key => comms.trigger(key,flyWithDon);
  const touch = () => $('touch').hidden = phase !== 'running' || !showTouch;
  function clearHeld() {
    pointers.clear();
    keys.clear();
    for (const b of document.querySelectorAll('.held')) b.classList.remove('held');
  }
  function setPhase(value) {
    phase = value;
    document.body.dataset.phase = value;
    clearHeld();
    last = performance.now();
    dirty = true;
    touch();
    $('intro').hidden = phase !== 'ready';
    $('launch-wrap').hidden = phase !== 'ready' && phase !== 'paused';
    $('guide').hidden = phase !== 'running';
    $('pause').disabled = phase === 'ready';
    $('btn-rescue').disabled = phase !== 'running';
    $('start').innerHTML = (phase === 'paused' ? 'Resume operation' : 'Start operation') + ' <span>→</span>';
    $('pause').setAttribute('aria-label',phase === 'paused' ? 'Resume' : 'Pause');
    $('pause').querySelector('span').textContent = phase === 'paused' ? 'Resume' : 'Pause';
  }
  function setDomain(domain,announce = true) {
    changeDomain(s,domain);
    craft.setDomain(domain);
    for (const b of document.querySelectorAll('[data-domain]')) b.setAttribute('aria-pressed',b.dataset.domain === domain);
    scene.background.setHex(domain === 'sub' ? 0x053347 : 0x152531);
    scene.fog.color.copy(scene.background);
    scene.fog.far = domain === 'sub' ? 95 : 176;
    sky.color.setHex(domain === 'sub' ? 0x77e7f8 : 0xe4f4ff);
    if (announce && phase !== 'paused') radio(domain);
    rig.reset(rig.mode);
    dirty = true;
  }
  function updateControls() {
    $('btn-voice').querySelector('span').textContent = comms.enabled ? 'Voice on' : 'Voice off';
    $('btn-voice').setAttribute('aria-pressed',comms.enabled);
    set('btn-role',flyWithDon ? 'Fly with The Don' : 'Play as The Don');
    $('btn-role').setAttribute('aria-pressed',flyWithDon);
    wing.setEnabled(flyWithDon);
    lamps.setLightsOn(lights);
    set('btn-lights',lights ? 'Lights on' : 'Lights off');
    $('btn-lights').setAttribute('aria-pressed',lights);
    dirty = true;
  }
  function reset() {
    comms.reset();
    rank.hide();
    s = newRun();
    setPhase('ready');
    setDomain('air',false);
    wing.setEnabled(false);
    cave.time = 0;
    for (let i=0;i<gates.length;i++) cave.setCleared(i,false);
    speedCall = caveCall = warned = false;
    rig.reset();
    set('btn-view','Chase view');
    hero = true;
    updateControls();
  }
  function start() {
    if (phase !== 'ready' && phase !== 'paused') return;
    comms.unlock();
    if (phase === 'ready') {
      hero = false;
      rig.reset(rig.mode);
      radio('launch');
    }
    setPhase('running');
    document.activeElement?.blur();
  }
  function pause() {
    if (phase === 'running') {
      setPhase('paused');
      comms.reset();
    } else if (phase === 'paused') start();
  }
  function rescueRun() {
    if (phase !== 'running') return;
    rescue(s,gates);
    rig.reset(rig.mode);
    radio('rescue');
  }
  $('start').onclick = start;
  $('pause').onclick = pause;
  $('reset').onclick = reset;
  $('btn-lights').onclick = () => {lights = !lights;updateControls()};
  $('btn-role').onclick = () => {
    flyWithDon = !flyWithDon;
    updateControls();
    if (phase === 'running') radio(flyWithDon ? 'wing' : 'solo');
  };
  $('btn-voice').onclick = () => {
    comms.setVoice(!comms.enabled);
    if (comms.enabled) comms.unlock();
    updateControls();
  };
  $('btn-rescue').onclick = rescueRun;
  for (const b of document.querySelectorAll('[data-domain]')) b.onclick = () => {
    if (s.domain !== b.dataset.domain) {
      comms.unlock();
      setDomain(b.dataset.domain);
    }
  };
  const commands = {KeyM:'btn-role',KeyX:'btn-lights',KeyL:'btn-lights',KeyR:'btn-rescue',KeyV:'btn-voice',
    Digit1:'btn-mode-air',Digit2:'btn-mode-sub',Digit3:'btn-mode-ground',Escape:'pause',KeyP:'pause'};
  const changePower = n => {
    s.power = T.MathUtils.clamp(s.power+n,0,100);
    dirty = true;
  };
  window.addEventListener('keydown', e=>{
    if (phase === 'complete' || e.ctrlKey || e.altKey || e.metaKey || e.target.isContentEditable ||
        /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Tab') return;
    showTouch = false; touch();
    if (e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if ((e.code==='Enter'||e.code==='Space') && e.target.tagName!=='BUTTON') {
      e.preventDefault();
      if (phase==='running') pause(); else start();
    }
    if (commands[e.code]) $(commands[e.code]).click();
    if (['Equal','NumpadAdd'].includes(e.code)) changePower(10);
    if (['Minus','NumpadSubtract'].includes(e.code)) changePower(-10);
    if (phase === 'running') keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch') {showTouch=true;touch()}});
  for (const b of document.querySelectorAll('[data-key]')) {
    const key = b.dataset.key;
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,key);
      b.classList.add('held');
      if (key === 'Equal' || key === 'Minus') changePower(key === 'Equal'?10:-10);
    });
    b.addEventListener('lostpointercapture',e=>{pointers.delete(e.pointerId);b.classList.remove('held')});
  }
  function suspend() {
    clearHeld();
    if (phase === 'running') pause();
    comms.stopAudio();
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();failure('Graphics paused. Waiting for the browser to restore WebGL.')});
  canvas.addEventListener('webglcontextrestored',()=>{$('failure').hidden=true;$('hud').hidden=false;dirty=true});
  function resize() {
    camera.aspect = innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,reduced?1.25:1.5));
    renderer.setSize(innerWidth,innerHeight,false);
    rig.reset(rig.mode);
    dirty = true;
  }
  window.addEventListener('resize',resize);
  function held(code) {
    if (keys.has(code)) return 1;
    for (const key of pointers.values()) if (key===code) return 1;
    return 0;
  }
  function poll() {
    const pad = controls.pollGamepad();
    if (pad.lost && phase === 'running') pause();
    if (pad.armed && (pad.edges.length || pad.x || pad.y)) {
      showTouch=false; touch();
      if (pad.edges.includes(9)) phase === 'ready' ? start() : pause();
      if (pad.edges.includes(0) && phase === 'ready') start();
      if (pad.edges.includes(2)) $('btn-lights').click();
      if (pad.edges.includes(1)) rescueRun();
      if (pad.edges.includes(4)) changePower(-10);
      if (pad.edges.includes(5)) changePower(10);
    }
    set('hint',pad.connected ? 'Left stick  Steer & pitch  ·  LB / RB  Power  ·  Y / △  View  ·  X / □  Lights  ·  B / ○  Rescue  ·  Menu  Start / pause' : hint);
    return pad;
  }
  function hud() {
    const ticks = Math.floor(s.elapsed*10);
    set('timer',String(Math.floor(ticks/600)).padStart(2,'0') + ':' + (ticks%600/10).toFixed(1).padStart(4,'0'));
    set('hud-pace',Math.round(s.speed));
    set('hud-elev',s.y.toFixed(1)+' m');
    set('hud-power',s.power+'%');
    set('hud-reserve',Math.floor(s.reserve)+'%');
    $('hud-reserve').style.color = s.reserve < 20 ? '#ff926c' : '';
    $('power-bar').value = s.power;
    $('reserve-bar').value = s.reserve;
    set('hud-gates',s.cleared+' / '+gates.length);
    set('score',String(s.score).padStart(4,'0'));
    for (const [i,mark] of [...$('progress').children].entries()) mark.classList.toggle('done',i<s.cleared);
    const p = gates[s.cleared]?.position;
    if (p) {
      const dx = p.x - s.x, dy = p.y - s.y;
      const aim = Math.abs(dx) <= 3 ? 'Centered' : dx>0 ? 'Right →' : '← Left';
      const up = s.domain==='ground' || Math.abs(dy) < 4 ? '' : dy>0 ? '  ↑ Climb' : '  ↓ Descend';
      set('guide','Gate '+(s.cleared+1)+'   /   '+Math.round(s.z - p.z)+' m   ·   '+aim+up);
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || renderer.getContext().isContextLost()) return;
    const elapsed = Math.max(0,(now - last)/1000);
    const dt = Math.min(.25,elapsed);
    last = now;
    const pad = phase === 'complete' ? {x:0,y:0} : poll();
    if (!dirty && phase !== 'running') return;
    dirty = false;
    const steer = T.MathUtils.clamp(held('KeyD')+held('ArrowRight')-held('KeyA')-held('ArrowLeft')+pad.x,-1,1);
    const pitch = T.MathUtils.clamp(held('KeyW')+held('ArrowUp')-held('KeyS')-held('ArrowDown')+pad.y,-1,1);
    const delta = phase === 'running' ? dt : 0;
    if (phase === 'running') {
      const {cleared,misses} = s;
      step(s,gates,steer,pitch,delta);
      // Account for slow rendered frames in the timer without teleporting the vehicle.
      s.elapsed += elapsed - dt;
      if (s.cleared > cleared) cave.setCleared(cleared);
      if (s.reserve>35) warned=false;
      if (s.done) {
        setPhase('complete');
        radio('complete');
        rank.show({...s,flyWithDon,total:gates.length});
      } else if (s.misses>misses) {
        radio('miss');
        rig.reset(rig.mode);
      } else if (!warned && s.reserve<20) {warned=true;radio('lowReserve')}
      else if (!caveCall && s.z < -48 && s.elapsed>3) {caveCall=true;radio('cave')}
      else if (!speedCall && s.power>=90 && s.elapsed>7) {speedCall=true;radio('highPace')}
    }
    const external = rig.mode === 'chase';
    vehicle.position.set(s.x,s.y,s.z);
    const bank = s.domain==='ground' || motion.matches ? 0 : -.012*s.vx;
    vehicle.rotation.set(motion.matches?0:s.vy*.009, -.006*s.vx, bank);
    craft.pilot.mesh.visible = external;
    gear.visible = s.domain === 'air' && s.y < 2.75;
    gear.scale.y = T.MathUtils.clamp((2.75-s.y)/1.4,.01,1);
    for (const part of lamps.rig.children) if (part.isSpotLight) part.intensity = hero ? 52 : 310;
    craft.update(delta,s.speed,steer,s.domain==='ground'?0:pitch);
    wing.update(vehicle,gates[s.cleared]?.position,delta);
    // Keep the escort clear of the right wall when banking on the outside lane.
    wing.craftGroup.position.x = Math.min(19.4,wing.craftGroup.position.x);
    wing.craftGroup.position.y = Math.max(1.45,wing.craftGroup.position.y);
    bubbles.visible = s.domain==='sub';
    if (bubbles.visible) {
      bubbles.position.z = s.z+22;
      if (!motion.matches) {
        for (let i=1;i<dust.length;i+=3) {
          dust[i] = (dust[i]+delta*(.35+i%7*.22))%24;
          dust[i+1] = -((i*.823-s.z+130)%100);
        }
        motes.attributes.position.needsUpdate = true;
      }
    }
    cave.update(delta);
    hangar.setVisible(s.z > -54);
    placeShade(shade,vehicle,external);
    placeShade(leadShade,wing.craftGroup,wing.active);
    shutter.visible = slats.visible = hero && phase==='ready';
    if (hero && phase==='ready') {
      const aspect = camera.aspect;
      const zoom = Math.min(1.9,aspect < .76 ? .76/aspect : 1);
      camera.fov = aspect < 1 ? 61 : 48;
      camera.updateProjectionMatrix();
      camera.position.set(-7.3*zoom,4.5,8-9.3*zoom);
      camera.up.set(0,1,0);
      camera.lookAt(0,1.16,8);
    } else {
      rig.update(vehicle,s.domain,delta,s.speed / ({air:48,ground:38,sub:34})[s.domain]);
    }
    hud();
    renderer.render(scene,camera);
  }
  resize();
  reset();
  requestAnimationFrame(frame);
}
try { main(); } catch (error) {
  console.error(error);
  failure('This game needs WebGL 2. Enable hardware acceleration or open it in a current desktop browser.');
}
