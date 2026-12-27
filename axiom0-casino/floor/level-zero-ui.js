import { THREE } from './walk-kit.js';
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
function makeOpponent(){
  const root=new THREE.Group(), body=new THREE.MeshStandardMaterial({color:0x282333,metalness:.5,roughness:.6}),bright=new THREE.MeshStandardMaterial({color:0xdb4779,emissive:0xa31543,emissiveIntensity:.45});
  const mesh=(g,m,x,y,z)=>{const p=new THREE.Mesh(g,m);p.position.set(x,y,z);root.add(p);return p;};
  mesh(new THREE.OctahedronGeometry(.37),body,0,1.42,0);mesh(new THREE.CylinderGeometry(.23,.35,.48,6),body,0,.95,0);mesh(new THREE.BoxGeometry(.37,.065,.07),bright,0,1.48,.28);
  for(const s of [-1,1]){mesh(new THREE.BoxGeometry(.23,.65,.2),body,s*.42,.95,0);mesh(new THREE.BoxGeometry(.24,.5,.23),body,s*.16,.3,0);}
  const rune=mesh(new THREE.TorusGeometry(.23,.024,8,32),bright,0,1.02,.23);root.userData.rune=rune;
  return root;
}
// The same secondary renderer is reused for the profile and every encounter. The main city renderer stays untouched.
export function createShowcase(){
  let renderer=null,world=null,camera=null,hero=null,enemy=null,ring=null,target=null,raf=0,last=0,action='',actionAt=0,owned=[];
  const dispose=()=>{cancelAnimationFrame(raf);raf=0;if(world){world.traverse(o=>{if(o.isMesh){o.geometry?.dispose?.();if(o.userData.ownedMaterial){for(const m of [].concat(o.material||[]))m?.dispose?.();}}});world.clear();}for(const m of owned)m.dispose?.();owned=[];hero=enemy=ring=world=null;};
  function setup(container,profile,combat){
    dispose();target=container;action='';container.replaceChildren();
    try{renderer??=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x111620);container.append(renderer.domElement);
      world=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,30);camera.position.set(0,combat?2.0:1.3,combat?6.7:4.3);camera.lookAt(0,1,0);
      world.add(new THREE.HemisphereLight(0xe3edff,0x403023,2.5));const l=new THREE.DirectionalLight(0xffe0ab,3);l.position.set(3,5,5);world.add(l);
      const rim=new THREE.DirectionalLight(0x5e8de5,2);rim.position.set(-4,2,-3);world.add(rim);
      const mat=new THREE.MeshStandardMaterial({color:0x272a36,metalness:.4,roughness:.55});owned.push(mat); const base=new THREE.Mesh(new THREE.CylinderGeometry(combat?2.45:.86,combat?2.45:.86,.1,40),mat);base.position.y=-.06;world.add(base);
      const ringMat=new THREE.MeshBasicMaterial({color:0xd9b56e});owned.push(ringMat);ring=new THREE.Mesh(new THREE.TorusGeometry(.67,.022,8,48),ringMat);ring.rotation.x=Math.PI/2;ring.position.set(combat?-1.03:0,.01,0);world.add(ring);
      hero=actor(profile);hero.position.x=combat?-1.03:0;hero.rotation.y=combat?.8:.1;world.add(hero);
      if(combat){enemy=makeOpponent();enemy.position.x=1.03;enemy.rotation.y=-.6;world.add(enemy);enemy.traverse(o=>{if(o.isMesh)o.userData.ownedMaterial=true;});}
      const tick=now=>{if(!world||target!==container)return;try{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;const w=Math.max(2,container.clientWidth),h=Math.max(2,container.clientHeight);if(camera.aspect!==w/h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
        if(!reduce){animateHuman(hero,dt,0,0);if(!combat)hero.rotation.y=.18*Math.sin(now/1500);else {const p=Math.max(0,1-(now-actionAt)/500);hero.position.x=-1.03+(action==='strike'?Math.sin(Math.PI*p)*.55:0);hero.userData.rig?.arms?.forEach((a,i)=>{if(p>0&&action==='guard'){a.sh.rotation.x=-.8*p;a.elbow.rotation.x=-1.4*p;}if(i===1&&p>0&&action==='strike')a.sh.rotation.x=-p*1.2;});enemy.position.x=1.03+(action==='strike'?Math.sin(Math.PI*p)*.22:0);enemy.userData.rune.rotation.z+=dt;ring.material.color.setHex(action==='guard'&&p>0?0x6bc7f0:action==='focus'&&p>0?0x73e4ae:0xd9b56e);}}
        renderer.render(world,camera);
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
