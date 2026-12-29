import * as T from '../what-the-mind-cannot-3d/vendor/three.module.js';
import {GLTFLoader} from '../what-the-mind-cannot-3d/vendor/GLTFLoader.js';
import {clone} from '../what-the-mind-cannot-3d/vendor/SkeletonUtils.js';
import {createPlayerCar} from '../what-the-mind-cannot-3d/assets/i70-car.mjs';
import {MISSIONS,ENDINGS,BOUNDS,checkpoint,save,newState,start,target,jump,toggleVehicle,interact,fire,choose,tick,progress,dist} from './campaign.mjs';
import {NightAudio} from './audio.mjs';
const $=id=>document.getElementById(id), coarse=matchMedia('(pointer:coarse)').matches, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const audio=new NightAudio(), held=new Set(), touch=new Set();
let state, shot=null, shotUntil=0, titleCam=false, paused=false, action='title', cameraYaw=0, frameTime=0, acc=0, mapData, renderer, scene,camera, stage, actorGroup, hero, enforcer=[], witness, dorsey, car, markers=[], spotlight, beam, snow, skyLight, moon, lastStep=0, lastHP=100, promptUntil=0, previousFrame=0, raf=0;
const assetsBase=new URL('../what-the-mind-cannot-3d/assets/',import.meta.url);
const palette={
 alley:[0x122637,0x527885,0x2f363d,0x5a3c32],plant:[0x182327,0x7b9d91,0x313d41,0x5b4c42],
 roof:[0x142034,0x7091ce,0x414852,0x61473b],rail:[0x111e29,0x6b8199,0x353c40,0x57413c],
 stairs:[0x111a25,0x8095a9,0x42474c,0x5c6365],garage:[0x151f23,0x86a19b,0x383c3d,0x56514e],
 market:[0x203448,0x84a3c4,0x46525d,0x6d4136],station:[0x1c222e,0xa3a4b5,0x494743,0x987e63],
 river:[0x8c867d,0xf1cba0,0x4d6160,0x655c58]
};
const unit=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,12,8);
const M={
 concrete:new T.MeshStandardMaterial({color:0x515b5d,roughness:.84}),
 road:new T.MeshStandardMaterial({color:0x283137,roughness:.55,metalness:.09}),
 snow:new T.MeshStandardMaterial({color:0x99adb5,roughness:.95}),
 dark:new T.MeshStandardMaterial({color:0x262c31,roughness:.57,metalness:.33}),
 brass:new T.MeshStandardMaterial({color:0xbd945c,roughness:.38,metalness:.5}),
 brick:new T.MeshStandardMaterial({color:0x785448,roughness:.95}),
 blue:new T.MeshStandardMaterial({color:0x4b6575,roughness:.72}),
 rust:new T.MeshStandardMaterial({color:0x864d32,roughness:.79}),
 glass:new T.MeshStandardMaterial({color:0x243940,roughness:.23,metalness:.39}),
 warm:new T.MeshStandardMaterial({color:0xffd48c,emissive:0xffb35b,emissiveIntensity:2.1,roughness:.48}),
 cold:new T.MeshStandardMaterial({color:0xa0d7f0,emissive:0x73bed3,emissiveIntensity:1.6}),
 danger:new T.MeshStandardMaterial({color:0xf6665a,emissive:0xff3322,emissiveIntensity:1.1}),
 beacon:new T.MeshStandardMaterial({color:0xffc56b,emissive:0xff992d,emissiveIntensity:2.4}),
 steel:new T.MeshStandardMaterial({color:0x75828a,metalness:.7,roughness:.38}),
 water:new T.MeshStandardMaterial({color:0x314d63,metalness:.5,roughness:.24}),
};
const shadowMaterial=new T.MeshBasicMaterial({color:0x0a0f14,transparent:true,opacity:.44,depthWrite:false});
const shadowGeo=new T.CircleGeometry(1,24);shadowGeo.rotateX(-Math.PI/2);
const citySkins=[0x63584f,0x62433b,0x5c646a,0x554c46].map(color=>new T.MeshStandardMaterial({color,roughness:.93}));
function box(x,y,z,w,h,d,mat=M.concrete,parent=stage){const mesh=new T.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh}
function line(a,b,w,mat,y=.012){const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);if(d<.01)return;const m=box((a[0]+b[0])/2,y,(a[1]+b[1])/2,w,.025,d,mat);m.rotation.y=Math.atan2(dx,dz)}
function lamp(x,z,y=4,warm=true){
 box(x,y/2,z,.12,y,.12,M.steel);box(x,y,z,.45,.22,.45,warm?M.warm:M.cold);
 const light=new T.PointLight(warm?0xffc67e:0x92cbff,28,16,2);light.position.set(x,y-.15,z);stage.add(light);
}
function clearStage(){
 stage.traverse(o=>{if((o.isMesh||o.isPoints)&&o.geometry!==unit&&o.geometry!==sphere&&o.geometry!==shadowGeo){o.geometry.dispose()}});
 stage.traverse(o=>{if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}});stage.clear();markers=[];shot=null;spotlight=null;beam=null;snow=null;
}
function localFrame(anchor){
 const o=anchor.origin,a=anchor.line[0],b=anchor.line.at(-1);const z=Math.atan2(b[0]-a[0],b[1]-a[1]),sin=Math.sin(z),cos=Math.cos(z);
 return p=>[(p[0]-o[0])*cos-(p[1]-o[1])*sin,(p[0]-o[0])*sin+(p[1]-o[1])*cos+11];
}
function cityBackdrop(m){
 if(m.anchor===null)return;const local=localFrame(mapData.anchors[m.anchor]);
 for(const r of mapData.roads){
  let ps=r.points.map(local);for(let i=1;i<ps.length;i++){let a=ps[i-1],b=ps[i];if(Math.min(Math.hypot(...a),Math.hypot(...b))<90&&Math.hypot(b[0]-a[0],b[1]-a[1])<175)line(a,b,6.1,M.road,-.04)}
 }
 const windows=[], lit=[];
 for(let i=0;i<mapData.footprints.length;i++){
  const f=mapData.footprints[i],ps=f.ring.map(local);const xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]);let x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  if(x1<-95||x0>95||z1<-80||z0>110||x1>-16&&x0<16&&z1>-13&&z0<40)continue;
  const shape=new T.Shape();ps.forEach(([x,z],j)=>j?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:Math.max(3,Math.min(f.height,37)),bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);
  const model=new T.Mesh(geo,citySkins[i%citySkins.length]);model.receiveShadow=true;stage.add(model);
  if(z1<-30||z0>70||x1<-55||x0>55)continue;
  for(let j=1;j<ps.length;j++){const a=ps[j-1],b=ps[j],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<3||l>50)continue;const theta=Math.atan2(dx,dz);
   for(let k=1;k<=Math.min(6,Math.floor(l/3));k++){const q=k/(Math.min(6,Math.floor(l/3))+1);for(let h=2;h<Math.min(f.height-1,19);h+=3.1){const v=[a[0]+dx*q,h,a[1]+dz*q,theta];((i+j+k+Math.floor(h))%6===0?lit:windows).push(v)}}
  }
 }
 const inst=(rows,mat)=>{if(!rows.length)return;const mesh=new T.InstancedMesh(unit,mat,rows.length),o=new T.Object3D();for(let i=0;i<rows.length;i++){const [x,y,z,a]=rows[i];o.position.set(x,y,z);o.rotation.y=a;o.scale.set(.13,1.3,1.25);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}stage.add(mesh)};
 inst(windows,M.glass);inst(lit,M.warm);
}
function wall(x,z,w,d,h,mat=M.brick){return box(x,h/2,z,w,h,d,mat)}
function facade(x,z,w,h,mat=M.brick){wall(x,z,w,.55,h,mat);for(let a=-w/2+1.5;a<w/2-.5;a+=3){for(let y=2.7;y<h-1;y+=2.8){box(x+a,y,z-.29,1.52,1.6,.085,M.glass);if((Math.round(a+y)&3)===0)box(x+a,y,z-.35,1.34,1.4,.075,M.warm)}}}
function roomShell(m){
 const indoor=['plant','stairs','station','garage'].includes(m.look);
 if(indoor){wall(-14,13,.8,50,8,M.concrete);wall(14,13,.8,50,8,M.concrete);facade(0,38,28,9,M.brick);wall(0,-11,28,.6,7,M.dark);for(let z=-5;z<36;z+=8){box(-12,7.3,z,3,.3,1,M.cold);box(12,7.3,z,3,.3,1,M.cold)}}
 else {facade(-8,39,12,8);facade(8,39,12,11);wall(-14,13,.6,49,1.3,M.concrete);wall(14,13,.6,49,1.3,M.concrete);for(let z=-5;z<=35;z+=10){box(-12.2,.09,z,2,.18,5,M.snow);box(12.2,.09,z,2,.18,5,M.snow)}}
}
function sign(text,x,y,z,w=4,h=.82){
 const c=document.createElement('canvas');c.width=512;c.height=112;const g=c.getContext('2d');g.fillStyle='#141b20';g.fillRect(0,0,512,112);g.strokeStyle='#b99969';g.lineWidth=5;g.strokeRect(6,6,500,100);g.font='700 33px Arial';g.fillStyle='#ffdfad';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,56);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.position.set(x,y,z);mesh.userData.ownedMaterial=true;stage.add(mesh);
}
async function loadMaterials(){
 const loader=new T.TextureLoader();
 const sets=await Promise.allSettled(['asphalt','brick_red','brick_cream','dark_brick','dark_metal'].map(async name=>{
 const [base,normal,orm]=await Promise.all(['basecolor','normal','orm'].map(t=>loader.loadAsync(new URL('materials/'+name+'/'+t+'.png',assetsBase).href)));
 base.colorSpace=T.SRGBColorSpace;for(const t of [base,normal,orm]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);t.repeat.set(2,2)}
 return {base,normal,orm};}));
 const assign=(mat,index,repeat=2)=>{const ss=sets[index];if(ss.status!=='fulfilled')return;const {base,normal,orm}=ss.value;const cp=t=>{const c=t.clone();c.repeat.set(repeat,repeat);c.needsUpdate=true;return c};mat.map=cp(base);mat.normalMap=cp(normal);mat.roughnessMap=cp(orm);mat.normalScale.set(.65,.65);mat.color.setHex(0xb9bab9);mat.needsUpdate=true};
 assign(M.road,0,14);assign(M.brick,1,3);assign(M.concrete,2,3);assign(M.dark,3,2);assign(M.steel,4,2);citySkins.forEach((m,i)=>assign(m,i%2?1:3,.32));
}
function makeSet(m){
 const pal=palette[m.look];scene.background.setHex(pal[0]);scene.fog.color.setHex(pal[0]);scene.fog.near=27;scene.fog.far=m.look==='river'?120:92;skyLight.color.setHex(pal[1]);moon.color.setHex(m.look==='river'?0xffd8b2:0xb8d7ff);
 const indoor=['plant','stairs','station','garage'].includes(m.look);
 box(0,-.23,10,205,.4,205,M.road);cityBackdrop(m);
 box(0,-.09,13,28,.18,50,m.look==='river'?M.concrete:M.road);
 roomShell(m);
 const titleSigns={alley:'LANTERN ROOM • SERVICE',plant:'NIGHT PRESS / BAY 09',roof:'RELAY ACCESS',rail:'FREIGHT • NIGHT WATCH',stairs:'PARKING / LEVEL 10',garage:'PARKING • EXIT',market:'RIVER DISTRICT',station:'FICTIONAL CONCOURSE',river:'RIVER WALK'};
 sign(titleSigns[m.look],0,4.7,37.55,8,1.1);
 for(const x of [-13.1,13.1])for(let z=-8;z<37;z+=4){box(x,.48,z,.17,.96,.17,M.steel);box(x,.86,z,.2,.15,.2,M.brass);}
 if(!indoor){
  // Decorative facade bays, loading doors, edge rails and grounded city details.
  for(const x of [-10,10]){box(x,1.3,37,3.2,2.6,.18,M.steel);for(let y=.4;y<2.6;y+=.26)box(x,y,36.88,3.1,.035,.06,M.dark);box(x,2.88,36.9,3.6,.28,1.05,M.dark);}
  for(let z=-6;z<36;z+=7){box(-13,.34,z,1,.68,1.25,M.dark);box(-13,.79,z,1.05,.2,1.3,M.steel);box(13,.5,z+2,.75,1,.75,M.blue);}
  for(let z=-8;z<38;z+=4)box(0,.019,z,.11,.02,1.5,M.brass);
 }
 for(let z=-6;z<37;z+=9){lamp(-11.6,z,indoor?5.4:4.1,z%2===0);if(z%2===0)lamp(11.6,z+3,4.3,false)}
 for(const [x,z,w,h,d] of m.cover){
  const mat=m.look==='rail'?M.rust:m.look==='plant'?M.blue:m.look==='roof'||m.look==='stairs'?M.concrete:M.dark;
  box(x,h/2,z,w,h,d,mat);box(x,h+.035,z,w+.12,.07,d+.12,M.steel);
  if(m.look==='rail'){for(let k=-d/2+.6;k<d/2;k+=.8)box(x-w/2-.02,h/2,z+k,.09,h-.16,.09,M.steel);box(x,h*.65,z+d/2+.04,w-.5,.9,.08,M.brass)}
  else if(m.look==='alley'||m.look==='market'){for(let k=-d/2+.5;k<d/2;k+=.7)box(x+w/2+.015,h*.55,z+k,.07,h*.85,.11,M.steel);box(x,h*.75,z-d/2-.025,w-.2,.18,.07,M.brass)}
  else if(m.look==='plant'){for(let k=-w/2+.35;k<w/2;k+=.65){box(x+k,h*.57,z-d/2-.03,.45,.4,.05,M.steel)}}
  else if(m.kind==='climb'){box(x,h+.045,z-d/2+.13,w-.2,.08,.24,M.beacon)}
 }
 if(m.look==='rail'){for(const x of [-1.1,1.1])box(x,.035,13,.08,.06,49,M.steel);for(let z=-9;z<38;z+=1.4)box(0,.024,z,3.2,.04,.26,M.dark)}
 if(m.look==='plant'){for(let z=0;z<31;z+=7){box(10,.55,z,2,1.1,3,M.steel);box(10,1.3,z,1.6,.4,1.6,M.brass)}}
 if(m.look==='roof'){for(let h=1;h<8;h++){box(-9,h,28,.3,.85,.3,M.steel)}box(-9,8,28,.4,.4,.4,M.danger);wall(-12,27,.3,18,1.1,M.dark)}
 if(m.look==='stairs'){for(let z=1;z<31;z+=4){box(-8,4,z,.2,8,.2,M.steel);box(8,4,z,.2,8,.2,M.steel)}}
 if(m.look==='garage'){for(let z=-6;z<35;z+=6){box(-8,.015,z,4,.018,.08,M.brass);box(8,.015,z,4,.018,.08,M.brass)}}
 if(m.look==='market'){for(let z=0;z<34;z+=7){box(-12,2.5,z,1.8,.2,4,M.rust);box(12,2.1,z,1.8,.16,4,M.blue);box(-12,1.6,z,1.5,2,3.2,M.brick)}}
 if(m.look==='station'){
  // Fictional concourse only, no city snapshot geometry. Continuous floor-to-cap-to-beam support.
  for(let z=0;z<35;z+=8){
   for(const x of [-9,9]){
    box(x,3.35,z,.6,6.7,.65,M.brass);
    box(x,7,z,1.1,.6,1.1,M.concrete);
   }
   box(0,7.6,z,20,.6,.45,M.steel);
   if(z<32){
    // Two dark stems connect the beam to the metal housing; only the lower diffuser emits.
    for(const x of [-.72,.72])box(x,7,z,.08,.6,.08,M.steel);
    box(0,6.55,z,2,.3,.95,M.dark);
    box(0,6.37,z,1.86,.06,.82,M.warm);
   }
  }
 }
 if(m.look==='river'){box(0,-.1,64,200,.1,52,M.water);for(let x=-90;x<90;x+=9){box(x,.35,42,1,.7,.5,M.steel)}box(0,.7,42,180,.12,.15,M.steel);const sun=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xffdfa5}));sun.position.set(37,16,88);sun.scale.setScalar(6);stage.add(sun)}
 if(m.light){spotlight=new T.SpotLight(0xffe0af,110,30,.32,.68,1.6);spotlight.position.set(0,10,17);spotlight.target.position.set(0,0,17);stage.add(spotlight,spotlight.target);beam=new T.Mesh(new T.CylinderGeometry(1.6,1.6,.03,24),new T.MeshBasicMaterial({color:0xffdf99,transparent:true,opacity:.26,depthWrite:false}));beam.position.set(0,.08,17);beam.userData.ownedMaterial=true;stage.add(beam)}
 if(!indoor&&!reduced){
 const pos=new Float32Array(220*3);for(let i=0;i<pos.length;i+=3){pos[i]=Math.random()*60-30;pos[i+1]=Math.random()*17;pos[i+2]=Math.random()*70-15}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));snow=new T.Points(g,new T.PointsMaterial({color:0xd8e5eb,size:.045,transparent:true,opacity:.68}));snow.userData.ownedMaterial=true;stage.add(snow)}
}
function marker(o){
 const g=new T.Group();g.position.set(o.x,(o.y||0)+.05,o.z);stage.add(g);
 const ring=new T.Mesh(new T.TorusGeometry(o.type==='gate'?2:1.06,.055,8,40),M.beacon);ring.rotation.x=Math.PI/2;g.add(ring);
 if(o.type==='gate'){ring.rotation.x=0;ring.position.y=2.0;box(-2,1.9,0,.09,3.8,.09,M.beacon,g);box(2,1.9,0,.09,3.8,.09,M.beacon,g)}
 else if(o.type==='collect'){box(0,.31,0,.55,.5,.55,M.brass,g);box(0,.64,0,.1,.4,.1,M.beacon,g)}
 else {box(0,.6,0,.08,1.2,.08,M.beacon,g);box(0,1.2,0,.35,.14,.35,M.warm,g)}
 return {g,ring,o};
}
function actor(asset,name,scale=1){
 const root=clone(asset.scene);root.name=name;root.scale.setScalar(scale);root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});actorGroup.add(root);
 const mixer=new T.AnimationMixer(root),anims={};for(const clip of asset.animations)anims[clip.name.toLowerCase()]=mixer.clipAction(clip);let active=anims.idle;active?.play();
 const shadow=new T.Mesh(shadowGeo,shadowMaterial);shadow.position.y=.017;shadow.scale.set(.43,.9,1);root.add(shadow);return {root,set(mode){const a=anims[mode]||anims.idle;if(a&&a!==active){active?.fadeOut(.15);a.reset().fadeIn(.15).play();active=a}},update(dt){mixer.update(dt)}};
}
function announce(s,ms=4800){$('subtitle').textContent=s;$('subtitle').hidden=!s;promptUntil=performance.now()+ms}
function clearInput(){held.clear();touch.clear()}
function openPanel(kind,title,story,line,button){action=kind;clearInput();$('overlay').hidden=false;$('kicker').textContent=kind==='title'?'A BLUEBACK GAMING ORIGINAL':'MISFITS THEATRE · NIGHT SHIFT';$('title').textContent=title;$('story').textContent=story;$('dialogue').textContent=line||'';$('enter').textContent=button||'';$('enter').hidden=!button;$('enter').disabled=false;$('restart').hidden=kind!=='title'||checkpoint(localStorage)===0;$('read').hidden=!(story&&audio.speech);$('choices').hidden=true;$('touch').hidden=true;$('pause').disabled=true;$('prompt').hidden=true}
function sceneFor(chapter){
 state=newState(chapter);clearStage();const m=MISSIONS[chapter];makeSet(m);
 hero.root.visible=true;hero.root.position.set(0,0,-6);hero.root.rotation.y=0;
 enforcer.forEach((a,i)=>{const e=state.foes[i];a.root.visible=!!e;if(e){a.root.position.set(e.x,0,e.z);a.root.rotation.y=Math.PI;a.set('idle')}});
 witness.root.visible=chapter===1||chapter===6;if(witness.root.visible){witness.root.position.set(9,0,27);witness.root.rotation.y=Math.PI}
 dorsey.root.visible=chapter===8;if(dorsey.root.visible){dorsey.root.position.set(0,0,27);dorsey.root.rotation.y=Math.PI}
 car.root.visible=!!state.vehicle;if(state.vehicle){car.root.position.set(state.vehicle.x,0,state.vehicle.z);car.root.rotation.y=0}
 markers=state.objects.map(marker);cameraYaw=0;camera.position.set(0,4,-12);camera.lookAt(0,1.4,1);lastHP=100;lastStep=0;
 $('hud').hidden=true;$('subtitle').hidden=true;$('chapter').textContent='CHAPTER '+String(chapter+1).padStart(2,'0')+' / 09';$('mission').textContent=m.name;$('district').textContent=m.district;$('objective').textContent=m.goal;
}
function briefing(chapter){titleCam=false;sceneFor(chapter);save(localStorage,chapter);openPanel('briefing',MISSIONS[chapter].name,MISSIONS[chapter].narrator,MISSIONS[chapter].line+' '+MISSIONS[chapter].goal,'Begin chapter '+(chapter+1));audio.read(MISSIONS[chapter].narrator+' '+MISSIONS[chapter].line)}
function begin(){audio.unlock();if(!audio.ambience)audio.setAmbience(new URL('./night-ambience.mp3',import.meta.url).href);audio.resume();start(state);paused=false;$('overlay').hidden=true;$('hud').hidden=false;$('pause').disabled=false;$('touch').hidden=!coarse;announce(MISSIONS[state.chapter].line);clearInput();renderer.domElement.focus()}
function title(){titleCam=true;sceneFor(checkpoint(localStorage));const cp=checkpoint(localStorage);openPanel('title','Night Shift on the River','One Kansas City night. Nine cinematic chapters. Three possible endings. Rell Cordova must reclaim his future before dawn.','',cp?'Resume chapter '+(cp+1):'Begin the night')}
function complete(){audio.cue('complete');audio.quiet();if(state.chapter<MISSIONS.length-1){save(localStorage,state.chapter+1);openPanel('complete','Chapter complete',MISSIONS[state.chapter].name+' is behind you. The river is still ahead.','Next: '+MISSIONS[state.chapter+1].name,'Continue')}else title()}
function failed(){audio.cue('damage');audio.quiet();openPanel('failed','The night is not over','Rell was overwhelmed. Your chapter checkpoint is safe.','Review the cover, movement, and objective markers.','Retry chapter')}
function showChoices(){openPanel('choice','The contract','Dorsey holds the contract. Rell must decide what comes next.','Three decisions. One future.',null);$('choices').hidden=false;$('choices').replaceChildren();ENDINGS.forEach((e,i)=>{const b=document.createElement('button');b.textContent=e.label;b.dataset.ending=e.id;b.addEventListener('click',()=>{if(choose(state,i)){audio.quiet();openPanel('ended',e.title,e.body,'THE END','Return to title');save(localStorage,0);audio.read(e.body)}});$('choices').append(b)});audio.read('Dorsey holds the contract. Rell must decide what comes next.')}
function runAction(id){
 if(paused||state?.status!=='playing')return;let result;
 if(id==='jump'&&jump(state))audio.cue('jump');
 if(id==='vehicle'){const yes=toggleVehicle(state);if(yes){audio.cue('vehicle');announce(state.driving?'Vehicle ready. Accelerate and steer through the amber gates.':'On foot.')}else announce('Move close to the parked coupe.')}
 if(id==='interact'){result=interact(state);if(result==='collected'){audio.cue('collect');announce('Evidence recovered. Follow the next amber marker.')}else if(result==='choice')showChoices();else if(result==='complete')complete();else if(result==='boss-active')announce('The enforcer is still blocking the train doors.');else if(result==='too-far')announce('Move closer to the current marker.');else if(result==='vehicle-needed')announce('Drive through the gate.')}
 if(id==='fire'){const r=fire(state);if(r){
 if(!shot){shot=new T.Mesh(unit,M.beacon);stage.add(shot)}const p=state.player, end=r.foe||{x:p.x+Math.sin(p.yaw)*8,z:p.z+Math.cos(p.yaw)*8};let dx=end.x-p.x,dz=end.z-p.z;shot.position.set(p.x+dx*.5,p.y+1.25,p.z+dz*.5);shot.scale.set(.028,.025,Math.hypot(dx,dz));shot.rotation.y=Math.atan2(dx,dz);shot.visible=true;shotUntil=performance.now()+100;
 audio.cue(r.hit?'hit':'fire');if(r.hit)announce(r.foe.hp<=0?'Threat neutralized.':'Hit.',800)}}
}
function setPause(){
 if(state?.status!=='playing'||(!$('overlay').hidden&&!paused))return;paused=!paused;clearInput();
 if(paused){audio.quiet();openPanel('paused','Paused','Your chapter is paused.','Resume when you are ready.','Resume');$('pause').disabled=false}
 else {action='playing';$('overlay').hidden=true;$('touch').hidden=!coarse;$('pause').disabled=false;audio.resume();renderer.domElement.focus()}
}
$('enter').addEventListener('click',()=>{
 audio.unlock();if(action==='title')briefing(checkpoint(localStorage));else if(action==='briefing')begin();else if(action==='complete')briefing(state.chapter+1);else if(action==='failed')briefing(state.chapter);else if(action==='paused')setPause();else if(action==='ended')title()
});
$('restart').addEventListener('click',()=>{audio.unlock();briefing(0)});
$('pause').addEventListener('click',setPause);
$('read').addEventListener('click',()=>audio.read($('story').textContent+' '+$('dialogue').textContent));
$('audio').addEventListener('click',()=>{audio.setEnabled(!audio.enabled);$('audio').textContent=audio.enabled?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',String(audio.enabled));if(audio.enabled){audio.unlock();if(state?.status==='playing'&&!paused)audio.resume()}if(state?.status==='playing'&&!paused)renderer.domElement.focus()});
const keys={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint',KeyC:'crouch',KeyQ:'orbitL',KeyR:'orbitR'};
addEventListener('keydown',e=>{if(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'){e.preventDefault();if(!e.repeat)setPause();return}if(state?.status!=='playing'||paused)return;const k=keys[e.code];if(k){held.add(k);e.preventDefault()}const a={Space:'jump',KeyE:'interact',KeyF:'fire',KeyV:'vehicle'}[e.code];if(a&&!e.repeat){e.preventDefault();runAction(a)}});
addEventListener('keyup',e=>{const k=keys[e.code];if(k)held.delete(k)});
addEventListener('blur',()=>{clearInput();if(state?.status==='playing'&&!paused)setPause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(state?.status==='playing'&&!paused)setPause()}});
const down=k=>held.has(k)||touch.has(k);
document.querySelectorAll('[data-hold]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();touch.add(b.dataset.hold);b.setPointerCapture(e.pointerId)});for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>touch.delete(b.dataset.hold))});
document.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>runAction(b.dataset.act)));
function hud(){
 const p=state.player,m=MISSIONS[state.chapter],o=target(state);
 $('health').value=state.health;$('healthText').textContent=Math.ceil(state.health)+'%';$('alert').value=state.alert;$('alertText').textContent=Math.ceil(state.alert)+'%';$('mode').textContent=state.driving?'DRIVING':down('crouch')?'CROUCHED':'ON FOOT';$('target').textContent=o?o.label+' · '+Math.round(dist(p,o))+' m · '+progress(state):'Objective complete';
 const cur=state.driving?'W/S throttle · A/D steer':state.vehicle&&dist(p,state.vehicle)<2.8?'V / Drive · enter coupe':o&&dist(p,o)<2.15&&Math.abs(p.y-(o.y||0))<1.25?'E / Use · '+o.label:m.kind==='climb'?'Space / Jump · amber edges':'Follow the amber marker';$('prompt').textContent=cur;$('prompt').hidden=false;
 const c=$('map'),g=c.getContext('2d'),scale=3.3,point=(x,z)=>[90+x*scale,151-(z+9)*scale];g.fillStyle='#0e2029';g.fillRect(0,0,180,180);g.strokeStyle='#647c87';g.strokeRect(...point(BOUNDS.minX,BOUNDS.maxZ),(BOUNDS.maxX-BOUNDS.minX)*scale,(BOUNDS.maxZ-BOUNDS.minZ)*scale);g.fillStyle='#44545b';
 for(const [x,z,w,h,d] of m.cover){const q=point(x-w/2,z+d/2);g.fillRect(q[0],q[1],w*scale,d*scale)}
 for(const e of state.foes)if(e.hp>0){const q=point(e.x,e.z);g.fillStyle='#ef6c66';g.beginPath();g.arc(...q,3,0,Math.PI*2);g.fill()}
 if(o){const q=point(o.x,o.z);g.fillStyle='#ffd083';g.beginPath();g.arc(...q,5,0,Math.PI*2);g.fill()}
 if(state.vehicle){const q=point(state.vehicle.x,state.vehicle.z);g.fillStyle='#91c7de';g.fillRect(q[0]-3,q[1]-3,6,6)}
 const q=point(p.x,p.z);g.save();g.translate(...q);g.rotate(p.yaw);g.fillStyle='#b8f5dc';g.beginPath();g.moveTo(0,-6);g.lineTo(-4,4);g.lineTo(4,4);g.closePath();g.fill();g.restore();
}
function update(dt){
 if(!state||paused||state.status!=='playing')return;
 cameraYaw+=((down('orbitR')?1:0)-(down('orbitL')?1:0))*dt*1.4;
 const input={forward:Number(down('forward'))-Number(down('back')),side:Number(down('right'))-Number(down('left')),sprint:down('sprint'),crouch:down('crouch'),cameraYaw};const before=progress(state);tick(state,dt,input);
 if(progress(state)!==before&&state.driving)audio.cue('gate');
 if(state.health<lastHP-1){audio.cue('damage');lastHP=state.health}
 if(state.status==='complete'){complete();return}if(state.status==='failed'){failed();return}
 if(!state.driving&&state.speed>0&&state.player.vy===0&&state.time-lastStep>.48){audio.cue('step');lastStep=state.time}
}
function render(t){
 raf=requestAnimationFrame(render);const dt=Math.min(.20,Math.max(0,(t-previousFrame)/1000||0));previousFrame=t;acc=Math.min(.22,acc+dt);while(acc>=1/60){update(1/60);acc-=1/60}
 if(shot&&performance.now()>shotUntil)shot.visible=false;if(performance.now()>promptUntil)$('subtitle').hidden=true;
 if(!state)return;
 const p=state.player,drive=state.driving;hero.root.visible=!drive;hero.root.position.set(p.x,p.y,p.z);hero.root.rotation.y=p.yaw;hero.root.scale.y=down('crouch')&&!drive?.78:1;hero.set(state.status==='playing'&&!paused&&state.speed>4.5?'run':state.status==='playing'&&!paused&&state.speed>.1?'walk':'idle');if(!paused)hero.update(dt);
 enforcer.forEach((a,i)=>{const e=state.foes[i];a.root.visible=!!e&&e.hp>0;if(a.root.visible){a.root.position.set(e.x,0,e.z);a.root.rotation.y=Math.atan2(p.x-e.x,p.z-e.z);a.set(state.status==='playing'&&!paused&&dist(p,e)<7?'walk':'idle');if(!paused)a.update(dt)}});
 if(witness.root.visible&&!paused)witness.update(dt);if(dorsey.root.visible&&!paused)dorsey.update(dt);
 if(state.vehicle){car.root.position.set(state.vehicle.x,0,state.vehicle.z);car.root.rotation.y=state.vehicle.yaw;if(!paused)car.update(dt,state.vehicle.speed,(Number(down('right'))-Number(down('left')))*.28)}
 const o=target(state);for(const m of markers){m.g.visible=!m.o.done;m.ring.scale.setScalar(m.o===o&&!reduced?1+.075*Math.sin(t*.004):.85)}
 if(spotlight){let x=Math.sin(state.time*.8)*10;spotlight.position.x=x;spotlight.target.position.x=x;beam.position.x=x}
 if(snow&&!paused){const a=snow.geometry.attributes.position;for(let i=0;i<a.count;i++){a.setY(i,a.getY(i)-dt*.55<0?17:a.getY(i)-dt*.55)}a.needsUpdate=true}
 const yaw=drive?state.vehicle.yaw:cameraYaw,ds=drive?8.5:5.7,h=drive?4.3:3.1;
 const opening=titleCam&&state.status==='briefing';const desired=new T.Vector3(p.x-Math.sin(yaw)*ds-(opening?5.4:0),p.y+h+(opening?1.8:0),p.z-Math.cos(yaw)*ds-(opening?3:0));
 camera.position.lerp(desired,reduced?1:Math.min(1,dt*8));
 // The invented station's solid shell is behind the default spawn camera (-11.7 m).
 // Keep the camera inside its existing wall faces, without altering movement or the other sets.
 if(MISSIONS[state.chapter].look==='station'&&MISSIONS[state.chapter].anchor===null){
  camera.position.x=T.MathUtils.clamp(camera.position.x,-13.35,13.35);
  camera.position.z=T.MathUtils.clamp(camera.position.z,-10.45,37.45);
 }
 camera.lookAt(p.x+Math.sin(yaw)*2-(opening?4:0),p.y+1.25,p.z+Math.cos(yaw)*2+(opening?3:0));
 if(state.status==='playing'&&!paused&&t-frameTime>100){hud();frameTime=t}
 renderer.render(scene,camera)
}
async function init(){
 renderer=new T.WebGLRenderer({antialias:!coarse,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1:1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D game view. Use WASD to move and E to interact.');$('view').append(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x122637);scene.fog=new T.Fog(0x122637,27,92);camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.1,150);stage=new T.Group();actorGroup=new T.Group();scene.add(stage,actorGroup);
 skyLight=new T.HemisphereLight(0x8daacb,0x4f3f35,2.4);scene.add(skyLight);moon=new T.DirectionalLight(0xc8dfff,2.3);moon.position.set(-14,22,-12);scene.add(moon);const fill=new T.DirectionalLight(0xffbc8b,1.05);fill.position.set(13,10,25);scene.add(fill);
 const loader=new GLTFLoader();
 const [map,marcus,devon,tasha]=await Promise.all([fetch(new URL('map/scene.json',assetsBase)).then(r=>{if(!r.ok)throw new Error('Missing Blueback city snapshot');return r.json()}),...['marcus_vance','devon_brooks','tasha_jenkins'].map(n=>loader.loadAsync(new URL('characters/'+n+'.glb',assetsBase).href))]);
 await loadMaterials();mapData=map;if(!mapData.anchors||!mapData.footprints||!mapData.roads)throw new Error('Invalid local city snapshot');
 hero=actor(marcus,'Rell Cordova');witness=actor(tasha,'Nia Brooks');dorsey=actor(devon,'Isaiah Dorsey',1.04);enforcer=[actor(devon,'Fictional guard A'),actor(marcus,'Fictional guard B',.99),actor(devon,'Fictional guard C',1.02)];
 car=createPlayerCar({THREE:T,NIGHT:true});car.materials.paint.color.set(0x9c6d42);actorGroup.add(car.root);
 addEventListener('resize',()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1:1.5));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
 let drag=null;renderer.domElement.addEventListener('pointerdown',e=>{if(state.status!=='playing'||paused||state.driving)return;drag=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(drag===null)return;cameraYaw+=(drag-e.clientX)*.008;drag=e.clientX});for(const type of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(type,()=>drag=null);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);audio.quiet();clearInput();openPanel('error','3D view interrupted','Your saved chapter is intact. Reload to retry, or select the Classic edition.','','');$('pause').disabled=true});
 const params=new URLSearchParams(location.search);if(params.has('audit'))Object.defineProperty(window,'__NIGHT_SHIFT_AUDIT__',{value:()=>({chapter:state.chapter,status:state.status,player:{...state.player},progress:progress(state),health:state.health,driving:state.driving,render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries},assets:{roads:mapData.roads.length,footprints:mapData.footprints.length,rigs:6},paused}),configurable:false});
 title();raf=requestAnimationFrame(render)
}
init().catch(e=>{console.error('Night Shift 3D startup:',e);audio.quiet();openPanel('error','3D preview unavailable','The 3D assets could not load on this device. The original Classic edition is available above.','','');$('pause').disabled=true});
