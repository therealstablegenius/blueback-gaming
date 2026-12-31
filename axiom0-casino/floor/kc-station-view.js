import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {stationRoster} from './kc-community-core.js';
import {soul} from './kc-souls.js';
const put=(parent,tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e;};
const button=(p,t,fn)=>{const b=put(p,'button',t);b.type='button';b.addEventListener('click',fn);return b;};
export function mountStation(parent,stationId,minute){
 const data=stationRoster(stationId,minute);if(!data)return ()=>{};const {station,working,personnel,units}=data;
 put(parent,'h3',station.name);put(parent,'p',station.hours+' · '+working.length+' on duty / '+personnel.length+' scheduled staff · '+units.length+' SIM units. Original virtual facility; no real station layout or personnel data.');
 const controls=put(parent,'div');controls.className='safety-controls';const wrap=put(parent,'div');wrap.className='living-preview';const canvas=put(wrap,'canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label','Walkable fictional station: WASD to move, arrow keys to turn');const info=put(parent,'p','Select furniture or a staff member to inspect. WASD or on-screen controls to walk.');info.setAttribute('role','status');
 const list=put(parent,'details');put(list,'summary','On-duty personnel · '+working.length);const ul=put(list,'ul');for(const person of working)put(ul,'li',soul(person.id).name+' · '+person.job+' · '+person.unit);
 let renderer;try{renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true});}catch{canvas.hidden=true;put(wrap,'p','3D station requires WebGL; roster remains available.');return ()=>{};}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(Math.max(280,Math.min(850,wrap.clientWidth||700)),380,false);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,renderer.domElement.width/renderer.domElement.height,.08,80);scene.background=new THREE.Color(0xcbd4df);scene.add(new THREE.HemisphereLight(0xffffff,0x928b83,2.1));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(7,10,3);scene.add(sun);
 const geo=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,12,8),materials=new Map(),solid=[],inspect=[],actors=[],ownGeos=new Set([geo,sphere]);const mat=c=>{if(!materials.has(c))materials.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.72}));return materials.get(c);};
 const inspectable=(obj,label)=>{if(label){obj.userData.inspect=label;inspect.push(obj);}return obj;};
 function box(x,y,z,w,h,d,c,label=null,block=false,root=scene){const a=new THREE.Mesh(geo,mat(c));a.position.set(x,y,z);a.scale.set(w,h,d);root.add(a);inspectable(a,label);if(block)solid.push({x,z,w,d});return a;}
 const wall=0xbec9d1,wood=0x8d7256,steel=0x4c5d68,soft=0x486675,white=0xe8e9e4,black=0x20262b;
 box(0,-.1,0,26,.2,24,0xa8aba6);box(0,3.2,-12,26,6.4,.3,wall);box(-13,3.2,0,.3,6.4,24,wall);box(13,3.2,0,.3,6.4,24,wall);box(0,3.2,12,26,6.4,.3,wall);
 box(0,6.35,0,26,.15,24,white);
 for(let z=-9;z<12;z+=6)for(const x of [-8,0,8])box(x,6.15,z,3,.1,.5,0xfff3cb);
 // Open fictional public-service floor: reception, work stations, break area, training, equipment and vehicle display.
 function desk(x,z,label){box(x,.95,z,2.3,.18,1.25,wood,label,true);for(const dx of [-1,1])box(x+dx,.45,z,.12,.85,1.1,steel);box(x,1.38,z-.18,.8,.48,.1,black,label+' · monitor');box(x,.48,z+1.1,.7,.9,.7,soft,'Office chair',true);}
 function shelf(x,z,label){box(x,1.2,z,2.7,2.4,.6,steel,label,true);for(let y=.25;y<2.2;y+=.65){box(x,y,z+.05,2.55,.11,.58,white);for(let i=0;i<5;i++)box(x-1+i*.48,y+.22,z+.25,.30,.34,.17,[0xa4aeb5,0x677f8c,0xc69a55][i%3],label);}}
 function table(x,z,label){box(x,.8,z,3.4,.16,1.8,wood,label,true);for(const dx of [-1.5,1.5])for(const dz of [-.7,.7])box(x+dx,.4,z+dz,.12,.75,.12,steel);for(const dx of [-1.1,1.1])for(const dz of [-1.55,1.55])box(x+dx,.45,z+dz,.55,.9,.55,soft,'Training chair',true);}
 box(0,1.05,8,5,1.2,1.4,wood,'Public reception · fictional visitor assistance',true);box(0,1.65,8,5.1,.12,1.5,white);box(1,1.9,7.9,.75,.45,.13,black,'Reception monitor (no actual data)');
 for(const x of [-10,-7,-4])box(x,.48,10,2,.95,.75,soft,'Waiting bench',true);
 for(let z=-6;z<3;z+=4)desk(-8,z,station.service==='POLICE'?'Community assistance desk':station.service==='FIRE'?'Training and readiness desk':'SIM ambulance readiness desk');
 table(-3,-7,'Briefing table');shelf(-10,-10,'Training manuals and public forms');
 table(3,2,'Breakroom table');box(4,1.05,5,4,2.1,.7,white,'Kitchen cabinets and countertop',true);box(6.3,1.2,5,1.1,2.4,.8,steel,'Refrigerator',true);box(3,.95,5.45,1.1,.1,.6,steel,'Sink');
 for(let i=0;i<3;i++)box(11-i*1.2,1.15,-10,.95,2.3,.75,steel,'Personal locker (fictional)',true);
 if(station.service==='POLICE'){desk(8,-6,'Records and community services desk');desk(8,-2,'Training report desk');shelf(10,5,'Public-information materials');}
 else{for(let i=0;i<2;i++){box(8,.5,8-i*3,1.15,.75,2.2,wood,'Rest area bunk',true);box(8,.92,8-i*3,1.1,.18,2.1,white,'Mattress');box(8,1.07,8.7-i*3,1,.12,.55,soft,'Pillow');}shelf(10,0,'Clean training supplies');}
 const asset={POLICE:'police',FIRE:'fire',EMS:'ambulance'}[station.service],vehicle=solo(asset,{POLICE:0x18212b,FIRE:0xbd2727,EMS:0xf1f1ef}[station.service],{detail:true,shadow:false});vehicle.position.set(5.5,0,-7);vehicle.rotation.y=Math.PI/2;scene.add(vehicle);inspectable(vehicle,'Original '+asset+' model · SIM equipment display');solid.push({x:5.5,z:-7,w:Math.min(vehicle.userData.L,9),d:vehicle.userData.W});
 const workSpots=[[-8,-4.7],[-8,-.7],[-8,3.3],[1,6.9],[-3,-5.1],[3,3.8],[8,-3],[10,1.2],[5.5,-3.5],[-5,7]];
 for(const [i,p] of working.slice(0,workSpots.length).entries()){const [x,z]=workSpots[i],g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const name=soul(p.id).name,uniform=station.service==='POLICE'?0x18394c:station.service==='FIRE'?0x8e322d:0x245f6b,label=name+' · '+p.job+' · on duty (SIM)';const torso=box(0,1.17,0,.48,.66,.28,uniform,null,false,g);const head=new THREE.Mesh(sphere,mat([0x81583c,0xbd8c62,0xe1b894,0x694b37][p.id%4]));head.position.set(0,1.68,0);head.scale.set(.18,.22,.17);g.add(head);
 for(const side of [-1,1]){box(side*.13,.40,0,.18,.7,.2,0x253747,null,false,g);const arm=box(side*.33,1.16,0,.15,.54,.17,uniform,null,false,g);actors.push({arm,phase:i+side});box(side*.13,.08,.06,.21,.15,.32,black,null,false,g);}inspectable(g,label);g.rotation.y=i%2?Math.PI:0;}
 if(working.length>workSpots.length)put(parent,'p','Showing '+workSpots.length+' active staff models; complete duty roster above.');
 const pos={x:0,z:10,yaw:0},pressed=new Set(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let frame=0,last=performance.now(),dead=false;
 const collision=(x,z)=>Math.abs(x)>12.5||Math.abs(z)>11.5||solid.some(b=>Math.abs(x-b.x)<b.w/2+.25&&Math.abs(z-b.z)<b.d/2+.25);
 function move(f,s){const x=pos.x+Math.sin(pos.yaw)*f+Math.cos(pos.yaw)*s,z=pos.z-Math.cos(pos.yaw)*f+Math.sin(pos.yaw)*s;if(!collision(x,pos.z))pos.x=x;if(!collision(pos.x,z))pos.z=z;}
 function turn(delta){pos.yaw+=delta;}
 button(controls,'Walk forward',()=>move(.9,0));button(controls,'Back',()=>move(-.9,0));button(controls,'Step left',()=>move(0,-.8));button(controls,'Step right',()=>move(0,.8));button(controls,'Look left',()=>turn(-.35));button(controls,'Look right',()=>turn(.35));button(controls,'Return to entrance',()=>Object.assign(pos,{x:0,z:10,yaw:0}));
 const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
 const kd=e=>{if(keys.has(e.code)){e.preventDefault();e.stopPropagation();pressed.add(e.code);}},ku=e=>{pressed.delete(e.code);if(keys.has(e.code))e.stopPropagation();},blur=()=>pressed.clear();canvas.addEventListener('keydown',kd);canvas.addEventListener('keyup',ku);canvas.addEventListener('blur',blur);
 const click=e=>{canvas.focus();const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(inspect,true)[0];let o=hit?.object;while(o&&!o.userData.inspect)o=o.parent;info.textContent=o?.userData.inspect||'Walk closer and select an item or staff member.';};canvas.addEventListener('click',click);
 function loop(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000);last=now;const f=(pressed.has('KeyW')||pressed.has('ArrowUp')?1:0)-(pressed.has('KeyS')||pressed.has('ArrowDown')?1:0),s=Number(pressed.has('KeyD'))-Number(pressed.has('KeyA'));move(f*dt*2.7,s*dt*2.7);turn((Number(pressed.has('ArrowRight'))-Number(pressed.has('ArrowLeft')))*dt*1.8);camera.position.set(pos.x,1.7,pos.z);camera.lookAt(pos.x+Math.sin(pos.yaw),1.7,pos.z-Math.cos(pos.yaw));for(const a of actors)a.arm.rotation.x=Math.sin(now/650+a.phase)*.25;renderer.render(scene,camera);frame=requestAnimationFrame(loop);}
 frame=requestAnimationFrame(loop);return ()=>{dead=true;cancelAnimationFrame(frame);pressed.clear();canvas.removeEventListener('keydown',kd);canvas.removeEventListener('keyup',ku);canvas.removeEventListener('blur',blur);canvas.removeEventListener('click',click);for(const g of ownGeos)g.dispose();for(const m of materials.values())m.dispose();vehicle.traverse(o=>{if(o.geometry)o.geometry.dispose();});renderer.dispose();renderer.forceContextLoss();};
}
