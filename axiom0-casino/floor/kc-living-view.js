import * as THREE from './three.module.js';
import {PLACES,DAYS,staff,units,occupation,onDuty,rosterDay,populationStats,congregation,churchEvent,isOpen,PlayWallet} from './kc-living-core.js';
import {soul,ties} from './kc-souls.js';
import {STATIONS} from './kc-community-core.js';
import {mountStation} from './kc-station-view.js';
import {mountDirectory,mountLeague} from './kc-community-view.js';
const key='blueback-living-sim-wallet-v1',read=()=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
const save=w=>{try{localStorage.setItem(key,JSON.stringify(w.snapshot()));}catch{}};
const add=(p,tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;p.append(n);return n;};
const button=(p,label,fn)=>{const b=add(p,'button',label);b.type='button';b.addEventListener('click',fn);return b;};
function model(id,attendance,exterior=false){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x152234);
 scene.add(new THREE.HemisphereLight(0xfff5e0,0x69717b,2));
 const sun=new THREE.DirectionalLight(0xffe5ca,2);sun.position.set(10,18,7);scene.add(sun);
 const mats=new Map(),geometry=new THREE.BoxGeometry(1,1,1);
 const box=(x,y,z,w,h,d,color)=>{if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.75}));const b=new THREE.Mesh(geometry,mats.get(color));b.position.set(x,y,z);b.scale.set(w,h,d);scene.add(b);return b;};
 const C={wood:0x754b35,seat:0x8a3237,wall:0xe1d9c8,metal:0x222630,dark:0x111a23};
 box(0,-.15,0,34,.3,40,exterior?0x547b48:0xb3ab99);
 if(id==='church'&&exterior){
  box(-6,3,-5,16,6,23,0xd3c0a1);box(-6,6.3,-5,17,1,24,0x4d3731);box(-6,8,-16,4,4,4,C.wall);box(-6,11,-16,.25,2,.25,C.wood);box(-6,11,-16,1.6,.25,.25,C.wood);
  box(10,.04,-4,8,.1,13,0x8d9293);box(10,1.5,-4,3,2.4,9,0xf2d061);box(10,2.3,-4,3.05,1,6,0x38546a);box(10,1.1,-.8,3.07,.45,.5,0xf3f1df);
  for(const x of [8.5,11.5])for(const z of [-7,0])box(x,.5,z,.55,1,1,C.metal);
  box(9,.04,10,12,.1,11,0xaa925e);for(const x of [5,13])for(const z of [7,13])box(x,1.5,z,.2,3,.2,0xb63d31);box(9,3,10,8,.2,.2,0xb63d31);box(7,1.1,10,2,.2,1,0x457fb1);box(11,1.1,10,2,.2,1,0x457fb1);box(14,1,14,4,.2,2,0xe9b945).rotation.z=-.45;
 }else if(id==='church'){
  box(-16,3,0,.5,6,39,C.wall);box(16,3,0,.5,6,39,C.wall);box(0,4,-19,32,8,.5,C.wall);
  box(0,.35,-14.8,29,.7,8,0x202937);box(0,.7,-15,24,.18,6,0x5a4d44);box(0,1.45,-13,1.6,1.5,1,0xb6a68e);for(let i=0;i<3;i++)box(0,.12+i*.11,-10.4-i*.35,12,.23+i*.22,.38,0xc2a980);for(const x of [-14,14]){box(x,3.5,-17,1.2,7,1,0x293742);box(x,3.5,-16.45,.18,6.7,.12,0xe7c987);}for(let i=0;i<8;i++){box(-12+i*3.4,6.5,-15,.8,.3,.8,0xe7c987);const stageLight=new THREE.SpotLight(0xffd9a3,18,16,.42,.6,1);stageLight.position.set(-12+i*3.4,6.3,-15);stageLight.target.position.set(-12+i*3.4,0,-14);scene.add(stageLight,stageLight.target);}
  box(0,5,-18.6,14,7.875,.25,C.dark);for(const x of [-11.7,11.7])box(x,4.8,-18.4,6.2,3.5,.25,0x1b344d);for(const x of [-8.6,8.6]){box(x,4,-18,1.5,3,.8,C.metal);box(x,.9,-12,1.1,1.8,1.1,C.metal);}
  box(0,.02,5,3,.03,29,0x6e2933);
  // Two 10-person pews in each of 20 rows = 400 seats.
  for(let row=0;row<20;row++)for(const side of [-1,1]){const z=-9+row*1.3,x=side*8;box(x,.5,z,12,.18,.72,C.seat);box(x,.95,z+.35,12,.65,.14,C.wood);box(x-5.85,.35,z,.3,.7,.6,C.wood);box(x+5.85,.35,z,.3,.7,.6,C.wood);}
  if(attendance){const crowd=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:0x4d7484}),attendance),obj=new THREE.Object3D();for(let i=0;i<attendance;i++){const r=Math.floor(i/20),si=i%20<10?-1:1,col=i%10;obj.position.set(si*8-5.4+col*1.2,1.05,-9+r*1.3);obj.scale.set(.48,.85,.42);obj.updateMatrix();crowd.setMatrixAt(i,obj.matrix);}scene.add(crowd);}
 }else{
  box(0,3,-19,32,6,.5,C.wall);box(-16,3,0,.5,6,39,C.wall);box(16,3,0,.5,6,39,C.wall);
  if(id==='hospital'){for(let i=0;i<8;i++){const x=i%2?9:-9,z=-12+Math.floor(i/2)*7;box(x,.6,z,2,.8,4,0x6b9da7);box(x,1.05,z,1.8,.2,3.8,0xf7f7f0);box(x,1.25,z-1.2,1.8,.25,.8,0xffffff);box(x+2,1,z,1,2,.8,C.metal);}}
  else if(id==='school'){box(0,3,-18,18,2.6,.2,0x244739);for(let i=0;i<30;i++){const x=(i%6-2.5)*4,z=-10+Math.floor(i/6)*5;box(x,1,z,2,.2,1.5,C.wood);box(x,.45,z+1.25,1,.9,1,0x466c96);}}
  else if(id==='bank'){box(0,1.1,-10,26,2.2,2,C.wood);for(let i=0;i<5;i++)box(-10+i*5,2.6,-10,.1,1.3,2,0xc0d8dd);for(let i=0;i<8;i++)box(-10+i*3,.5,7,2,.4,1,C.seat);}
  else{for(let i=0;i<5;i++){const x=-12+i*6;box(x,1.1,0,2,2.2,17,C.wood);for(let j=0;j<8;j++)box(x,2.35,-7+j*2,1.4,.3,1.4,j%2?0xe5b448:0x477a62);}box(10,1.1,14,5,2.2,2,C.wood);}
 }
 return scene;
}
function videoId(raw){try{const u=new URL(raw);if(u.protocol!=='https:')return null;const h=u.hostname.toLowerCase(),id=h==='youtu.be'?u.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(h)?(u.searchParams.get('v')||u.pathname.match(/^\/(?:live|embed|shorts)\/([^/]+)/)?.[1]):null;return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;}catch{return null;}}
export function connectLivingCity(dialog,launch,{clock,onOpen,onClose,storefronts=()=>[],city=()=> 'KC'}){
 const body=dialog.querySelector('[data-living-body]'),wallet=new PlayWallet(read());const sermons=['lYKbS9a8OIQ','HxQZbKnSIpo'];let sermonIndex=0;let selection='church',page=0,exterior=false,renderer=null,scene=null,media=null,mounted=null;
 function dispose(){if(mounted){mounted();mounted=null;}if(media){media.remove();media=null;}if(scene){const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene=null;}if(renderer){renderer.dispose();renderer.forceContextLoss();renderer=null;}}
 function render(){dispose();body.replaceChildren();const minute=clock(),day=Math.floor(minute/1440),stats=populationStats(minute),p=PLACES.find(x=>x.id===selection);
 add(body,'p',`${DAYS[day%7]} · simulation day ${day+1} · ${Math.floor(minute%1440/60).toString().padStart(2,'0')}:${Math.floor(minute%60).toString().padStart(2,'0')} · ${stats.total.toLocaleString()} residents · ${stats.working.toLocaleString()} on duty · ${stats.off.toLocaleString()} off duty`);
 const nav=add(body,'div');nav.className='safety-controls';for(const q of PLACES)button(nav,q.name,()=>{selection=q.id;page=0;exterior=false;render();});for(const svc of ['EMS','POLICE','FIRE'])button(nav,svc+' roster',()=>{selection=svc;page=0;render();});
 const extra=add(body,'div');extra.className='safety-controls';button(extra,'Business & job directory',()=>{selection='directory';render();});button(extra,'Howard League Sports',()=>{selection='league';render();});for(const station of STATIONS)button(extra,station.name,()=>{selection=station.id;render();});
 if(selection==='directory'){mounted=mountDirectory(body,minute,{storefronts,visitStation:id=>{selection=id;render();}});return;}if(selection==='league'){mounted=mountLeague(body);return;}if(STATIONS.some(s=>s.id===selection)){mounted=mountStation(body,selection,minute);return;}
 const controls=add(body,'div');controls.className='safety-controls';
 if(!p){const rows=[...staff].filter(([,x])=>x.service===selection);add(body,'h3',selection+' fictional workforce · '+rows.length+' staff');add(body,'p',units.filter(u=>u.service===selection&&u.crew.every(id=>onDuty(id,minute))).length+' scheduled units on duty. All personnel are fictional.');const list=add(body,'ul');for(const [id,o] of rows.slice(page*12,page*12+12)){const s=soul(id),family=ties(id).filter(t=>t.kind.includes('sibling')).map(t=>soul(t.id).name).join(', ');add(list,'li',s.name+' · '+o.job+' · '+o.unit+' · '+(onDuty(id,minute)?'On duty':'Off duty')+' · Family: '+(family||'not listed')+' · '+Array.from({length:7},(_,n)=>DAYS[(day+n)%7]+' '+rosterDay(id,day+n)).join(' | '));}if(page>0)button(controls,'Previous',()=>{page--;render();});if((page+1)*12<rows.length)button(controls,'Next',()=>{page++;render();});return;}
 add(body,'h3',p.name);add(body,'p',p.hours+' · '+(isOpen(p,minute)?'Open':'Closed')+' · '+(stats.counts[p.id]||0).toLocaleString()+' assigned residents');
 const wrap=add(body,'div');wrap.className='living-preview';let screenView=null;const canvas=add(wrap,'canvas');canvas.setAttribute('aria-label',p.name+' fictional 3D view');
 const event=churchEvent(minute),attendees=p.id==='church'?congregation(minute,id=>soul(id).temperament.faith,city()==='STL'?'STL':'KC'):[];
 if(p.id==='church'){button(controls,exterior?'Enter sanctuary':'View church bus & playground',()=>{exterior=!exterior;render();});add(body,'p',`400 seats · 40 pews · ${attendees.length} simulated voluntary attendees · ${event||'No service in progress'} · one visitor seat reserved.`);button(controls,'Attend service',()=>{if(!event){add(body,'p','Next services: Sunday 10 AM; Tuesday 7 PM (simulation clock).');return;}add(body,'p','You are seated in the sanctuary.');if(exterior){exterior=false;render();}});}
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(Math.max(280,Math.min(760,wrap.clientWidth||680)),300,false);scene=model(p.id,attendees.length,exterior);const camera=new THREE.PerspectiveCamera(52,renderer.domElement.width/renderer.domElement.height,.1,150);let angle=0;const draw=()=>{camera.position.set(Math.sin(angle)*28,exterior?24:13,Math.cos(angle)*(exterior?37:32));camera.lookAt(0,1,-2);renderer.render(scene,camera);};draw();screenView=()=>{camera.position.set(0,5,-5);camera.lookAt(0,5,-18.6);renderer.render(scene,camera);};button(controls,'Rotate view',()=>{if(media){media.remove();media=null;}angle+=Math.PI/6;draw();});}catch{dispose();canvas.hidden=true;add(wrap,'p','3D view unavailable on this device; services remain accessible.');}
 if(p.id==='church'){add(body,'p','Large sanctuary screen · left/right speaker system. Howard’s first two links are the starting screen rotation. Sunday begins with link 1; Tuesday begins with link 2. Skip forward manually or enter another approved URL. Playback is user-initiated and subject to the publisher’s embedding permission.');const input=add(body,'input');input.type='url';sermonIndex=event==='Tuesday Bible study'?1:0;input.value='https://youtu.be/'+sermons[sermonIndex];input.placeholder='https://www.youtube.com/watch?v=…';input.setAttribute('aria-label','Approved sermon URL');const play=()=>{const id=videoId(input.value);if(!id){add(body,'p','Enter a valid public YouTube video or live link.');return;}if(media)media.remove();if(exterior){add(body,'p','Enter the sanctuary before playing the screen.');return;}screenView?.();media=add(wrap,'iframe');media.className=screenView?'living-sermon-screen':'';media.title='Church sermon player';media.src='https://www.youtube-nocookie.com/embed/'+id+(sermons.includes(id)?'?playlist='+sermons.filter(x=>x!==id).join(',')+'&loop=1&autoplay=1':'?autoplay=1');media.allow='autoplay; encrypted-media; picture-in-picture';media.allowFullscreen=true;media.referrerPolicy='strict-origin-when-cross-origin';const a=add(body,'a','Open sermon on YouTube if embedding is unavailable');a.href='https://www.youtube.com/watch?v='+id;a.target='_blank';a.rel='noopener noreferrer';};button(body,'Play sermon rotation',play);button(body,'Next sermon',()=>{sermonIndex=(sermonIndex+1)%sermons.length;input.value='https://youtu.be/'+sermons[sermonIndex];play();});}
 if(p.items){add(body,'p','Visitor wallet: '+wallet.balance+' SIM credits (no real money).');for(const [i,item] of p.items.entries()){const b=button(body,item[0]+' · '+item[1]+' credits',()=>{const receipt=wallet.buy(p.id,i,clock());if(receipt){save(wallet);render();add(body,'p','Receipt: '+receipt.item+' · '+receipt.price+' SIM credits');}else add(body,'p','Purchase unavailable: closed or insufficient credits.');});b.disabled=!isOpen(p,minute)||wallet.balance<item[1];}}
 if(p.id==='bank')add(body,'p','Play-credit balance: '+wallet.balance+'. No banking transactions, deposits or financial accounts.');
 }
 launch.addEventListener('click',()=>{if(dialog.open)return;onOpen();dialog.showModal();render();});dialog.addEventListener('close',()=>{dispose();onClose();});return {render};
}
