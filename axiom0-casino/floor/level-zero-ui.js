import { THREE, LOW } from './walk-kit.js';
import { buildHuman, buildHoward, animateHuman } from './truth-ave-humans.js';
import { normalizeProfile, PALETTES, startBattle, takeTurn, TIPS } from './level-zero-core.js';
const $ = id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderText=(el,t)=>{el.textContent=t;};
function actor(profile){
  if(profile.mode==='howard'){const m=buildHoward();for(const k of ['halo','aura','glow'])if(m.userData.howard?.[k])m.userData.howard[k].visible=false;return m;}
  const color=PALETTES.suit[profile.suit];
  return buildHuman({height:profile.height/100,skin:PALETTES.skin[profile.skin],build:profile.build,hair:PALETTES.hair[profile.hair],jacket:color,top:color,legs:color,shoes:0x111319});
}
// Original fictional oath construct; Y-up meters, shared showcase platform top = -0.01.
// Paired forms share geometry in an instanced batch. No physics / hitbox changes.
export function makeOpponent(low=LOW){
  const root=new THREE.Group();
  root.name='oath-construct';
  const shell=new THREE.MeshStandardMaterial({color:0x34303e,metalness:.7,roughness:.43});
  const joint=new THREE.MeshStandardMaterial({color:0x272531,metalness:.23,roughness:.72});
  const edge=new THREE.MeshStandardMaterial({color:0x77707e,metalness:.8,roughness:.34});
  const bright=new THREE.MeshStandardMaterial({color:0xdb4779,emissive:0xa31543,emissiveIntensity:.45,metalness:.05,roughness:.42});
  const n=low?6:10;
  function part(name,geometry,material,x,y,z){
    const m=new THREE.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);root.add(m);return m;
  }
  function pair(name,geometry,material,x,y,z){
    const m=new THREE.InstancedMesh(geometry,material,2);m.name=name;
    const pose=new THREE.Matrix4();for(let i=0;i<2;i++)m.setMatrixAt(i,pose.makeTranslation((i?1:-1)*x,y,z));
    m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();root.add(m);return m;
  }
  const cyl=(top,bottom,height)=>new THREE.CylinderGeometry(top,bottom,height,n,1);
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  // Contact path from grounded shoes through ankle/shin, knee, thigh and pelvic shell.
  pair('sole',box(.22,.10,.34),joint,.16,.04,.045); // bottom exactly -0.01
  pair('boot-shell',box(.20,.09,.29),shell,.16,.125,.04);
  pair('shin',cyl(.090,.080,.27),shell,.16,.286,0);
  pair('knee',cyl(.097,.097,.10),edge,.16,.422,0);
  pair('thigh',cyl(.11,.095,.25),shell,.16,.57,0);
  part('pelvis',cyl(.23,.25,.18),joint,0,.70,0);
  part('torso',cyl(.30,.23,.43),shell,0,.99,0);
  part('upper-rim',cyl(.27,.30,.045),edge,0,1.185,0);
  part('neck',cyl(.095,.13,.15),joint,0,1.26,0);
  part('head',new THREE.OctahedronGeometry(.32),shell,0,1.47,0);
  // Two visor facets follow the octahedron instead of a floating face block.
  const visor=new THREE.BufferGeometry(),verts=[];
  for(const y of [.015,.065])for(const x of [-.145,0,.145])verts.push(x,1.47+y,.32-Math.abs(x)-y+.006);
  visor.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  visor.setIndex([0,1,3,1,4,3,1,2,4,2,5,4]);visor.computeVertexNormals();
  part('visor',visor,bright,0,0,0);
  // Shoulders meet the torso rim; arm shells are joined by contrasting collar joints.
  pair('shoulder',cyl(.145,.12,.18),edge,.35,1.135,0);
  pair('upper-arm',cyl(.115,.095,.25),shell,.40,.955,0);
  pair('elbow',cyl(.087,.087,.09),joint,.40,.7975,0);
  pair('forearm',cyl(.105,.083,.25),shell,.40,.64,0);
  pair('hand',box(.145,.16,.16),joint,.40,.47,0);
  // Existing rune within its circular display location, mechanically seated on a chest bezel.
  part('chest-bezel',new THREE.CylinderGeometry(.234,.234,.055,n*2,1),joint,0,1.02,.28).rotation.x=Math.PI/2;
  const rune=part('rune',new THREE.TorusGeometry(.185,.018,low?5:8,low?20:32),bright,0,1.02,.315);
  root.userData.rune=rune;
  return root;
}
// Original fictitious exhibit platform, not a city/map mesh. Metric envelope is
// identical to the earlier disk: y=-.110..-.010, radius .86 / 2.45 m.
// Soft local contact occlusion is an analytic approximation, not a cast shadow.
export function makeShowcasePlatform(combat, tier='medium'){
  const segments=tier==='low'?24:tier==='high'?40:32;
  const size=tier==='low'?32:64, radius=combat?2.45:.86;
  const root=new THREE.Group();root.name='showcase-platform';
  const layer=(name,top,bottom,lo,hi,color,metalness,roughness)=>{
    const mat=new THREE.MeshStandardMaterial({color,metalness,roughness});
    const m=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,hi-lo,segments),mat);
    m.name=name;m.position.y=(hi+lo)/2;m.userData.ownedMaterial=true;root.add(m);return m;
  };
  layer('deck',radius-.012,radius,-.05,-.01,0x30333c,.10,.79);
  layer('edge-band',radius,radius,-.062,-.05,0x77716a,.72,.37);
  layer('skirt',radius-.018,radius-.018,-.11,-.062,0x22252d,.26,.65);
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5)*2/size-1,(y+.5)*2/size-1);
    const a=Math.max(0,1-r*r);
    pixels[(y*size+x)*4+3]=Math.round(110*a*a);
  }
  const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
  const mat=new THREE.MeshBasicMaterial({map:texture,color:0x000000,transparent:true,depthWrite:false});
  const geometry=new THREE.PlaneGeometry(1,1);
  const shadow=(name,w,d,x)=>{
    const m=new THREE.Mesh(geometry,mat);m.name=name;m.rotation.x=-Math.PI/2;
    m.position.set(x,-.0095,0);m.scale.set(w,d,1);m.userData.ownedMaterial=true;root.add(m);return m;
  };
  const heroShadow=shadow('hero-contact',.86,.68,combat?-1.03:0);
  const enemyShadow=combat?shadow('construct-contact',.78,.58,1.03):null;
  return {root,texture,heroShadow,enemyShadow};
}
export function followShowcaseContact(stage,hero,enemy){
  stage.heroShadow.position.x=hero.position.x;stage.heroShadow.position.z=hero.position.z;
  if(stage.enemyShadow&&enemy){stage.enemyShadow.position.x=enemy.position.x;stage.enemyShadow.position.z=enemy.position.z;}
}
// The same secondary renderer is reused for the profile and every encounter. The main city renderer stays untouched.
export function createShowcase(){
  let renderer=null,world=null,camera=null,hero=null,enemy=null,ring=null,target=null,raf=0,last=0,action='',actionAt=0,owned=[],stage=null;
  const dispose=()=>{cancelAnimationFrame(raf);raf=0;const materials=new Set(owned),geometries=new Set();if(world){world.traverse(o=>{if(o.isMesh){if(o.geometry)geometries.add(o.geometry);if(o.userData.ownedMaterial){for(const m of [].concat(o.material||[]))materials.add(m);}}});world.clear();}for(const g of geometries)g.dispose?.();for(const m of materials)m?.dispose?.();stage?.texture.dispose();stage=null;owned=[];hero=enemy=ring=world=null;};
  function setup(container,profile,combat){
    dispose();target=container;action='';container.replaceChildren();
    try{renderer??=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x111620);container.append(renderer.domElement);
      world=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,30);camera.position.set(0,combat?2.0:1.3,combat?6.7:4.3);camera.lookAt(0,1,0);
      world.add(new THREE.HemisphereLight(0xe3edff,0x403023,2.5));const l=new THREE.DirectionalLight(0xffe0ab,3);l.position.set(3,5,5);world.add(l);
      const rim=new THREE.DirectionalLight(0x5e8de5,2);rim.position.set(-4,2,-3);world.add(rim);
      stage=makeShowcasePlatform(combat,LOW?'low':new URLSearchParams(location.search).get('quality')==='high'?'high':'medium');world.add(stage.root);
      const ringMat=new THREE.MeshBasicMaterial({color:0xd9b56e});owned.push(ringMat);ring=new THREE.Mesh(new THREE.TorusGeometry(.67,.022,8,48),ringMat);ring.rotation.x=Math.PI/2;ring.position.set(combat?-1.03:0,.01,0);world.add(ring);
      hero=actor(profile);hero.position.x=combat?-1.03:0;hero.rotation.y=combat?.8:.1;world.add(hero);
      if(combat){enemy=makeOpponent();enemy.position.x=1.03;enemy.rotation.y=-.6;world.add(enemy);enemy.traverse(o=>{if(o.isMesh)o.userData.ownedMaterial=true;});}
      const tick=now=>{if(!world||target!==container)return;try{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;const w=Math.max(2,container.clientWidth),h=Math.max(2,container.clientHeight);if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
        if(!reduce){animateHuman(hero,dt,0,0);if(!combat)hero.rotation.y=.18*Math.sin(now/1500);else {const p=Math.max(0,1-(now-actionAt)/500);hero.position.x=-1.03+(action==='strike'?Math.sin(Math.PI*p)*.55:0);hero.userData.rig?.arms?.forEach((a,i)=>{if(p>0&&action==='guard'){a.sh.rotation.x=-.8*p;a.elbow.rotation.x=-1.4*p;}if(i===1&&p>0&&action==='strike')a.sh.rotation.x=-p*1.2;});enemy.position.x=1.03+(action==='strike'?Math.sin(Math.PI*p)*.22:0);enemy.userData.rune.rotation.z+=dt;ring.material.color.setHex(action==='guard'&&p>0?0x6bc7f0:action==='focus'&&p>0?0x73e4ae:0xd9b56e);}}
        followShowcaseContact(stage,hero,enemy);renderer.render(world,camera);
      }catch{cancelAnimationFrame(raf);return;}raf=requestAnimationFrame(tick);};last=performance.now();raf=requestAnimationFrame(tick);
    }catch{dispose();container.textContent=profile.name+' — 3D preview unavailable; the character settings still apply.';}
  }
  return {show:setup,animate(a){action=a;actionAt=performance.now();},pause:dispose};
}
export function readProfile(){
  return normalizeProfile({mode:$('lz-mode').value,name:$('lz-name').value,role:$('lz-role').value,skin:$('lz-skin').value,suit:$('lz-suit').value,hair:$('lz-hair').value,build:$('lz-build').value,height:$('lz-height').value});
}
export function writeProfile(p){
  for(const k of ['mode','name','role','skin','suit','hair','build','height'])if($('lz-'+k))$('lz-'+k).value=p[k];
}
export function bindBuilder(showcase,saved){
  writeProfile(saved);
  const update=()=>{const p=readProfile();$('lz-custom').hidden=p.mode==='howard';renderText($('lz-profile-name'),p.name);renderText($('lz-role-summary'),({guardian:'Guardian — extra resolve, stronger counter',investigator:'Investigator — stronger barrier disruption',sentinel:'Sentinel — stronger strike'})[p.role]);showcase.show($('lz-preview'),p,false);};
  $('lz-mode').addEventListener('change',()=>{if($('lz-mode').value==='custom'&&$('lz-name').value==='Howard Rice')$('lz-name').value='The Architect';update();});
  for(const id of ['role','skin','suit','hair','build','height'])$('lz-'+id).addEventListener('change',update);
  $('lz-name').addEventListener('input',()=>renderText($('lz-profile-name'),readProfile().name));update();
}
export function fight({level,opponent,profile,difficulty,showcase}){
  const panel=$('lz-battle'),stage=$('lz-combat-stage'),actions=[...panel.querySelectorAll('[data-action]')],retry=$('lz-retry'),continueButton=$('lz-continue');let state=startBattle(level,profile,difficulty);
  $('lz-opponent').textContent=opponent;$('lz-combat-hero').textContent=profile.name;panel.hidden=false;showcase.show(stage,profile,true);
  return new Promise(resolve=>{
    const draw=()=>{ $('lz-resolve').max=state.max;$('lz-resolve').value=state.resolve;$('lz-integrity').max=state.enemyMax;$('lz-integrity').value=state.enemy;$('lz-resolve-label').textContent=state.resolve+' / '+state.max;$('lz-integrity-label').textContent=state.enemy+' / '+state.enemyMax;$('lz-intent').textContent=state.status==='active'?TIPS[state.intent]:state.status==='won'?'Victory — oath seal recovered.':'Your resolve is depleted. Retry without losing your evidence.';$('lz-combat-log').textContent=state.log;actions.forEach(el=>el.disabled=state.status!=='active');retry.hidden=state.status!=='lost';continueButton.hidden=state.status!=='won';};
    const onAction=e=>{if(state.status!=='active')return;const action=e.currentTarget.dataset.action;state=takeTurn(state,action);showcase.animate(action);draw();if(state.status==='won')continueButton.focus();if(state.status==='lost')retry.focus();};
    const onRetry=()=>{state=startBattle(level,profile,difficulty);draw();actions[0].focus();};
    const onContinue=()=>{if(state.status!=='won')return;actions.forEach(el=>el.removeEventListener('click',onAction));retry.removeEventListener('click',onRetry);continueButton.removeEventListener('click',onContinue);showcase.pause();panel.hidden=true;resolve(true);};
    actions.forEach(el=>el.addEventListener('click',onAction));retry.addEventListener('click',onRetry);continueButton.addEventListener('click',onContinue);draw();actions[0].focus();
  });
}
