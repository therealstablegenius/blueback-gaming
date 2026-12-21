// Adapted from therealstablegenius/blueback3dengine b64e1a1193a0d06ccdb7073ea4675ad0b1ab6c29.
// Visual-only adapter. Render the server projection, never infer an opponent's cards.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {AxiomHyperEngine} from './AxiomHyperEngine.js';
import {AxiomRenderEngine} from './AxiomRenderEngine.js';
import {layout,diff,tableSize,stageHeight} from './table-layout.js';
const wheel=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const tau=Math.PI*2;
function texture(key,draw,cache){
 if(cache.has(key))return cache.get(key);
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';draw(ctx);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;cache.set(key,map);return map;
}
function pips(c,n,x,y,d){
 c.fillStyle='#211816';
 const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n];
 for(const j of dots){c.beginPath();c.arc(x+(j%3-1)*d,y+(Math.floor(j/3)-1)*d,d*.29,0,tau);c.fill()}
}
function face(c,v){
 const g=c.createLinearGradient(0,0,0,512);
 for(const [n,color] of [[0,'#ad9065'],[.2,'#ffefd1'],[.48,'#fffffc'],[.8,'#fff3d6'],[1,'#ab8355']])g.addColorStop(n,color);
 c.fillStyle=g;c.fillRect(0,0,512,512);
 if(Array.isArray(v)){c.fillStyle='#896233';c.fillRect(25,254,462,4);c.save();c.scale(1.75,1);pips(c,v[0],146,127,75);pips(c,v[1],146,385,75);c.restore();return}
 if(typeof v==='number'){
  const suit='♠♥♦♣'[Math.floor(v/13)],r='A23456789TJQK'[v%13].replace('T','10');
  c.fillStyle='♥♦'.includes(suit)?'#b00e25':'#131821';c.font='bold 94px Georgia';
  c.fillText(r,78,64);c.fillText(suit,78,145);c.font='244px Georgia';c.fillText(suit,256,275);
  c.rotate(Math.PI);c.font='bold 94px Georgia';c.fillText(r,-432,-444);return
 }
 if(v==='CHERRY'){
  c.strokeStyle='#306530';c.lineWidth=17;
  for(const x of [159,342]){
   c.beginPath();c.moveTo(x,310);c.quadraticCurveTo(x,174,290,76);c.stroke();
   const red=c.createRadialGradient(x-30,280,4,x,316,96);red.addColorStop(0,'#fff');red.addColorStop(.22,'#fe2a40');red.addColorStop(1,'#720013');
   c.fillStyle=red;c.beginPath();c.arc(x,312,91,0,tau);c.fill()
  }return
 }
 if(v==='BELL'){c.fillStyle='#e09a0d';c.strokeStyle='#805215';c.lineWidth=12;c.beginPath();c.moveTo(77,347);c.bezierCurveTo(181,272,87,118,256,98);c.bezierCurveTo(425,118,331,272,435,347);c.closePath();c.fill();c.stroke();for(const y of [76,390]){c.beginPath();c.arc(256,y,31,0,tau);c.fill();c.stroke()}return}
 const label=({SEVEN:'7',TENX7:'7',DIAMOND:'♦'})[v]||v;
 if(v==='BAR'){c.fillStyle='#110e10';c.fillRect(30,150,452,212)}
 c.font='italic 1000 '+(label.length===1?430:155)+'px Georgia';
 c.lineWidth=16;c.strokeStyle='#612012';c.strokeText(label,254,282,436);c.lineWidth=9;c.strokeStyle='#ffcf57';c.strokeText(label,254,274,436);
 c.fillStyle=v==='BAR'?'#fff':v==='DIAMOND'?'#166da0':'#cf0016';c.fillText(label,254,274,436);
 if(v==='TENX7'){c.font='bold 90px Georgia';c.fillStyle='#170b09';c.fillText('10×',378,398)}
}
// Original, neutral card stock artwork, separate from the legacy symbol atlas.
// Correct aspect of the printed marks for the tall card surface.
function blackjackPrint(c,v){
 c.fillStyle='#e4dfd1';c.fillRect(0,0,512,512);c.strokeStyle='#8f8674';c.lineWidth=7;c.beginPath();c.roundRect(3,2,506,508,[36,36,36,36]);c.stroke(); // an edge you can see when cards overlap
 if(typeof v!=='number'){ // the back: a woven diamond in the house colours
  c.fillStyle='#12304a';c.fillRect(26,20,460,472);c.strokeStyle='#d4af37';c.lineWidth=6;c.strokeRect(40,32,432,448);c.lineWidth=2;c.strokeStyle='#d4af3766';
  c.save();c.beginPath();c.rect(44,36,424,440);c.clip();for(let k=-512;k<1024;k+=36){c.beginPath();c.moveTo(k,0);c.lineTo(k+512,512);c.moveTo(k+512,0);c.lineTo(k,512);c.stroke()}c.restore();
  c.save();c.scale(1.5,1);c.fillStyle='#12304a';c.beginPath();c.arc(512/3,256,58,0,tau);c.fill();c.fillStyle='#d4af37';c.font='bold 74px Georgia';c.fillText('◆',512/3,258);c.restore();return
 }
 if(v>=52){c.save();c.scale(1.5,1);c.fillStyle=v===53?'#a51e30':'#151b21';c.font='bold 72px Georgia';c.fillText('J',44,56);c.font='190px Georgia';c.fillText('★',512/3,256);c.font='bold 40px Georgia';c.fillText('JOKER',512/3,410);c.restore();return}
 const suit='♠♥♦♣'[Math.floor(v/13)],rank='A23456789TJQK'[v%13].replace('T','10');
 c.fillStyle='♥♦'.includes(suit)?'#a51e30':'#151b21';
 c.save();c.scale(1.55,1);
 const corner=()=>{c.font='bold 80px Georgia';c.fillText(rank,47,51);c.font='60px Georgia';c.fillText(suit,47,110)};
 corner();c.font='184px Georgia';c.fillText(suit,512/3.1,256);
 c.translate(512/1.55,512);c.rotate(Math.PI);corner();c.restore();
}
// Original ivory polymer artwork: near-neutral albedo with a dark inset-pip
// approximation. The aspect correction keeps all pips circular on a 2:1 tile.
function dominoPrint(c,v){
 c.fillStyle='#e6dfd0';c.fillRect(0,0,512,512);
 c.fillStyle='#332f29';c.fillRect(22,250,468,12);
 c.save();c.scale(1.92/.94,1);
 const cx=256*.94/1.92;
 for(let k=0;k<2;k++){
  const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][v[k]];
  for(const j of dots){
   const x=cx+(j%3-1)*68,y=128+k*256+(Math.floor(j/3)-1)*68;
   const g=c.createRadialGradient(x,y+3,14,x,y,23);
   g.addColorStop(0,'#201e1a');g.addColorStop(.81,'#302d28');g.addColorStop(1,'#7b7469');
   c.fillStyle=g;c.beginPath();c.arc(x,y,23,0,tau);c.fill()
  }
 }
 c.restore()
}
function roundedCard(w,h){
 const r=w*.065,x=w/2,y=h/2,s=new T.Shape();
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
 s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 return s;
}
window.mountBlueback=host=>{
 const engine=new AxiomRenderEngine(host),hyper=new AxiomHyperEngine(host,engine);
 const {scene,camera,renderer}=engine;
 engine.controls.enabled=false;renderer.domElement.style.touchAction='pan-y';renderer.shadowMap.enabled=false;
 scene.background=new T.Color(0x100a0b);scene.fog=null;
 const cache=new Map(),group=new T.Group();scene.add(group);
 const metal=new T.MeshStandardMaterial({color:0xf1ae48,roughness:.23,metalness:.92});
 const dark=new T.MeshStandardMaterial({color:0x380711,roughness:.29,metalness:.45});
 const ivory=new T.MeshStandardMaterial({color:0xf9e6bc,roughness:.28});
 const mats=new Map();
 const art=(key,fn)=>{if(!mats.has(key))mats.set(key,new T.MeshBasicMaterial({map:texture(key,fn,cache),toneMapped:false}));return mats.get(key)};
 const pbrArt=(key,fn,roughness)=>{if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({map:texture(key,fn,cache),metalness:0,roughness}));return mats.get(key)};
 const stock=new T.MeshStandardMaterial({color:0xe3ddd0,metalness:0,roughness:.84});
 // A single reusable painted contact shadow for thin cards; not a shadow map.
 let contact;
 function cardContact(){
  if(!contact)contact=new T.MeshBasicMaterial({map:texture('blackjack-contact-v1',c=>{
   c.clearRect(0,0,512,512);c.shadowColor='#000b';c.shadowBlur=34;
   c.fillStyle='#0007';c.beginPath();c.roundRect(65,57,382,398,30);c.fill();
  },cache),transparent:true,depthWrite:false,opacity:.65,toneMapped:false});
  return contact;
 }


 function mesh(geo,mat,x=0,y=0,z=0,parent=group){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
 const box=(w,h,d,mat,x,y,z)=>mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(.055,d/3)),mat,x,y,z);
 let key='',objects=[],spin=null,began=0,raf=0,width=5,height=2,rotor=null,endAngle=0,priorRound=-1,last3=null,room0='';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function render(now){
  const angle=hyper._stepDeterministicPhysics(now);
  const busy=tween(now);
  if(spin){
   const t=reduce.matches?1:Math.min(1,Math.max(0,(now-began)/850));
   if(rotor)rotor.rotation.z=endAngle+tau*2*(1-t)**3;
   else objects.forEach((o,i)=>{const q=Math.min(1,t*1.35/(1+i*.055));o.rotation.x=(1-q)**2*(spin==='reels'?tau:-1);o.position.z=o.userData.z+.13*Math.sin(q*Math.PI)});
   if(t<1)raf=requestAnimationFrame(render);else{spin=null;hyper.injectAxiomTelemetry({});if(busy)raf=requestAnimationFrame(render)}
  }else if(busy)raf=requestAnimationFrame(render);
  group.rotation.y=spin&&!rotor&&!reduce.matches?Math.sin(angle)*.025:0;
  renderer.render(scene,camera);
 }
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=30;
  camera.position.set(0,0,Math.max(width/camera.aspect,height)/.5359+.36);
  camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 }
 const observer=new ResizeObserver(()=>{resize();if(lost)return;if(last3&&!last3.grid&&key==='table')table(last3.game,last3.room?.state,last3.room?.seat,last3.selection);cancelAnimationFrame(raf);render(performance.now())});observer.observe(host);
 // Losing the GPU (phones do this in the background) must never leave a blank table: the page's own cards take over
 // at once, and the 3D view comes back by itself when the browser returns the context.
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);document.body.classList.remove('rendered');document.body.classList.add('lost3d')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  for(const t of cache.values())t.needsUpdate=true;lost=false;document.body.classList.remove('lost3d');resize();
  if(last3){draw(last3);document.body.classList.add('rendered')}
 });
 const ray=new T.Raycaster();
 renderer.domElement.addEventListener('click',e=>{
  const rect=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  if(lost)return;let hit=ray.intersectObjects([...nodes.values()],true)[0]?.object;
  while(hit&&hit.userData.key===undefined)hit=hit.parent;
  if(hit&&hit.userData.pick!==undefined)window.stagePick?.(hit.userData.pick);
 });
 function clear(){
  const kept=new Set([...unit.values()].flatMap(u=>[u.body,u.print]));group.traverse(o=>{if(o.geometry&&!kept.has(o.geometry))o.geometry.dispose()});group.clear();objects=[];rotor=null;spin=null;cancelAnimationFrame(raf);
 }
 function animate(kind){cancelAnimationFrame(raf);began=performance.now();spin=kind;hyper.injectAxiomTelemetry({targetKelvin:6800,angularMultiplier:9,flux:1.4})}
 function reels(grid){
  const n=grid.length,m=grid[0].length,w=4.95/n,h=1.64/m;
  if(objects.length===0){
   box(5.35,1.99,.3,metal,0,0,-.28);box(5.22,1.88,.24,dark,0,0,-.18);
   for(let i=0;i<=n;i++)box(.05,1.73,.13,metal,(i-n/2)*w,0,.04);
   for(let i=0;i<n*m;i++){
    const geo=new T.PlaneGeometry(w-.085,h-.015,1,32),pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setZ(j,-.22*pos.getY(j)**2);
    const o=mesh(geo,ivory,(Math.floor(i/m)-(n-1)/2)*w,((m-1)/2-i%m)*h,.14);o.userData.z=.14;objects.push(o)
   }
  }
  grid.flat().forEach((v,i)=>objects[i].material=art(v,c=>face(c,v)));
 }
 function wheelScene(n){
  const map=art('wheel',c=>{
   c.translate(256,256);
   wheel.forEach((v,i)=>{c.save();c.rotate(i*tau/37);c.fillStyle=!i?'#006844':i%2?'#b80920':'#101219';c.fillRect(-21,-256,42,256);c.fillStyle='#fff2d6';c.font='bold 23px sans-serif';c.fillText(v,0,-219);c.restore()})
 });
 rotor=mesh(new T.CircleGeometry(.95,128),map);endAngle=wheel.indexOf(n??0)*tau/37;rotor.rotation.z=endAngle;
 for(const r of [.51,.72,.98])mesh(new T.TorusGeometry(r,.033,12,96),metal,0,0,.03);
 mesh(new T.CircleGeometry(.5,64),dark,0,0,.05);
 mesh(new T.SphereGeometry(.19,32,16),metal,0,0,.14);
 if(n!=null)mesh(new T.SphereGeometry(.067,24,16),ivory,0,.65,.15);
 }
 // ---- the table: every card, tile and die is one node with a lasting key (table-layout.js) ----
 const nodes=new Map(),unit=new Map();let items=[],felt='',size={w:5.2,h:2.07},last=null,moving=false,lost=false;
 const surfaces={
  blackjack:c=>{c.fillStyle='#103225';c.fillRect(0,0,512,512);weave(c,'#ffffff0d','#00000012');c.strokeStyle='#b99e62';c.lineWidth=2;c.strokeRect(6,10,500,492);},
  dominoes:c=>{c.fillStyle='#352a22';c.fillRect(0,0,512,512);weave(c,'#ffffff0b','#00000018');c.strokeStyle='#8c6845';c.lineWidth=3;c.strokeRect(6,10,500,492)},
 };
 function weave(c,a,b){c.fillStyle=a;for(let k=0;k<512;k+=4)c.fillRect(k,0,1,512);c.fillStyle=b;for(let k=0;k<512;k+=4)c.fillRect(0,k,512,1)}
 function setTable(game){
  clear();const {w,h}=size,red=['roulette','baccarat','craps'].includes(game);
  box(w,h,.22,metal,0,0,-.32);
  const mat=pbrArt('felt-v2:'+(surfaces[game]?game:red?'red':'green'),surfaces[game]||(c=>{const g=c.createRadialGradient(256,225,55,256,256,340);g.addColorStop(0,red?'#7a2233':'#0a5a47');g.addColorStop(1,red?'#2a0b13':'#062a26');c.fillStyle=g;c.fillRect(0,0,512,512);weave(c,'#ffffff0b','#00000014');c.strokeStyle='#ddb56f';c.lineWidth=3;c.strokeRect(6,10,500,492)}),.95);
  mesh(new T.PlaneGeometry(w-.14,h-.09),mat,0,0,-.19);
 }
 // Geometry is built once at one unit wide and scaled, so a hand can grow or shrink without rebuilding anything.
 function shapeOf(kind){
  if(unit.has(kind))return unit.get(kind);
  const card=kind==='card',h=card?1.5:1.92,t=card?.012:.27,sh=roundedCard(card?1:.97,card?h:h*.985);
  const body=card?new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false,curveSegments:6}):new RoundedBoxGeometry(1,h,t,3,.07);if(card)body.translate(0,0,-t/2);
  const print=new T.ShapeGeometry(sh,6),q=print.attributes.position,uv=print.attributes.uv,pw=card?1:.97,ph=card?h:h*.985;for(let j=0;j<q.count;j++)uv.setXY(j,q.getX(j)/pw+.5,q.getY(j)/ph+.5);
  const made={body,print,t,h};unit.set(kind,made);return made;
 }
 const printOf=(kind,v)=>kind==='tile'?pbrArt('domino-print-v1:'+v.join('-'),c=>dominoPrint(c,v),.67):pbrArt('card-print-v2:'+(v??'back'),c=>blackjackPrint(c,v??null),.73);
 const glow=new T.MeshBasicMaterial({color:0xffcf57,transparent:true,opacity:.85,toneMapped:false});
 function make(i){
  const o=new T.Group();group.add(o);o.userData={key:i.key};
  if(i.kind==='die'){const b=mesh(new RoundedBoxGeometry(1,1,1,3,.09),ivory,0,0,0,o);
   const faces=n=>art('die'+n,c=>{c.fillStyle='#fff3db';c.fillRect(0,0,512,512);pips(c,n,256,256,143)});
   for(const [n,x,y,z,rx,ry] of [[0,0,0,.502,0,0],[2,.502,0,0,0,Math.PI/2],[3,0,.502,0,-Math.PI/2,0]]){const f=mesh(new T.PlaneGeometry(.82,.82),n?faces(n):faces(i.v),x,y,z,b);f.rotation.set(rx,ry,0);if(!n)o.userData.top=f}return o}
  const u=shapeOf(i.kind),shadow=mesh(new T.PlaneGeometry(1.2,u.h*1.16),cardContact(),.02,-.03,-u.t/2-.004,o);shadow.renderOrder=-1;
  const body=new T.Group();o.add(body);mesh(u.body,stock,0,0,0,body);o.userData.body=body;o.userData.face=mesh(u.print,printOf(i.kind,i.v),0,0,u.t/2+.002,body);
  const rim=mesh(new T.ShapeGeometry(roundedCard(1.1,u.h+.1),6),glow,0,0,-u.t/2,body);rim.visible=false;o.userData.rim=rim;return o;
 }
 const goal=i=>({x:i.x,y:i.y+(i.sel?i.h*.12:0),z:(i.z||0)+(i.kind==='tile'?i.w*.135-.18:i.kind==='die'?.35:-.17)+(i.sel?.08:0),r:i.rot||0,s:i.w,flip:0});
 function place(o,g){o.position.set(g.x,g.y,g.z);o.rotation.z=g.r;o.scale.setScalar(Math.max(.001,g.s));if(o.userData.body)o.userData.body.rotation.y=g.flip}
 const at=o=>o.userData.at;
 function send(o,to,ms,delay=0,arc=0){o.userData.from={...at(o)};o.userData.to=to;o.userData.t0=performance.now()+delay;o.userData.ms=reduce.matches?0:ms;o.userData.arc=arc;moving=true}
 /** Apply only what changed. A new version number or a selection never deals a card again. */
 function update(next,first){
  const d=diff(items,next),shoe={x:size.w/2-.5,y:size.h/2-.4,z:.5,r:-.35,s:.5,flip:Math.PI};let n=0;
  for(const k of d.gone){const o=nodes.get(k);nodes.delete(k);send(o,{...at(o),y:size.h/2+.7,s:.01},260);o.userData.leaving=true}
  for(const i of next){
   let o=nodes.get(i.key);const g=goal(i);
   if(!o){o=make(i);nodes.set(i.key,o);o.userData.at={...shoe,flip:i.kind==='card'&&i.v!=null?Math.PI:0};place(o,at(o));send(o,g,430,first?n*70:n*110,.35);n++}
   else if(d.roll.includes(i.key)){o.userData.top.material=art('die'+i.v,c=>{c.fillStyle='#fff3db';c.fillRect(0,0,512,512);pips(c,i.v,256,256,143)});o.userData.at={...g,x:g.x-2.2,y:g.y+.7,r:g.r-tau*1.5,z:g.z+.5};send(o,g,720,0,.5)}
   else if(d.flip.includes(i.key)){o.userData.next=printOf(i.kind,i.v);o.userData.at={...at(o),flip:0};send(o,g,460,0,.3);o.userData.turn=true}
   else if(d.move.includes(i.key)){if(i.kind==='tile')o.userData.face.material=printOf(i.kind,i.v);const far=Math.hypot(g.x-at(o).x,g.y-at(o).y)>.4;send(o,g,i.sel!==items.find(q=>q.key===i.key)?.sel&&!far?140:320,0,far?.25:0)}
   o.userData.pick=i.pick;if(o.userData.rim)o.userData.rim.visible=!!i.sel||!!i.end;
  }
  items=next;
 }
 function tween(now){
  if(!moving)return false;let busy=false;
  for(const o of [...group.children]){
   const u=o.userData;if(!u.to)continue;const t=u.ms?Math.max(0,Math.min(1,(now-u.t0)/u.ms)):1,e=1-(1-t)**3,g={};for(const k of ['x','y','z','r','s','flip'])g[k]=u.from[k]+(u.to[k]-u.from[k])*e;
   g.z+=Math.sin(Math.PI*t)*(u.arc||0);if(u.turn){g.flip=t<.5?t*Math.PI:(t-1)*Math.PI;if(t>=.5&&u.next){u.face.material=u.next;u.next=null}}
   place(o,g);u.at=t<1?{...g,z:g.z-Math.sin(Math.PI*t)*(u.arc||0)}:{...u.to};if(t<1){busy=true;continue}
   u.to=null;u.turn=false;if(u.leaving)drop(o);
  }
  return moving=busy;
 }
 function drop(o){group.remove(o)} // shared shapes and prints stay cached
 function table(game,s,p,selection){
  const mine=s?.hand||s?.hands?.[p],need=stageHeight(game,mine?.length||0,host.clientWidth||360);host.style.minHeight=need?Math.min(need,innerHeight*.6)+'px':'';
  const aspect=(host.clientWidth||5)/(host.clientHeight||2),want=tableSize(game,aspect),fresh=felt!==game||Math.abs(want.w-size.w)>.05||Math.abs(want.h-size.h)>.05;
  size=want;width=size.w;height=size.h;
  if(fresh){const keep=felt===game;felt=game;setTable(game);if(!keep)items=[];nodes.clear();resize();if(game!=='roulette'&&keep){for(const i of items){const o=make(i);nodes.set(i.key,o);o.userData.at=goal(i);place(o,at(o))}}}
  if(game==='roulette'){const n=s?.number??null;if(fresh||n!==last){if(!fresh)setTable(game);const was=last;last=n;wheelScene(n);if(n!=null&&(was!==n||fresh))animate('wheel')}return}
  const px=Math.min(host.clientWidth/size.w,host.clientHeight/size.h)||60;
  update(layout({game,s,p,selection:selection||[],size,px}),!items.length);
 }
 const draw=({game,grid,room,selection,spinning})=>{
  const p=room?.seat,s=room?.state;
  if(game==='slots')grid=s?.last[p]?.grid||[['SEVEN'],['BAR'],['CHERRY']];
  last3={game,grid,room,selection,spinning};if(lost)return false;
  if(grid){const next='grid:'+game+':'+grid.length;if(next!==key){clear();nodes.clear();items=[];felt='';width=5;height=2;key=next;resize()}}
  else{if(key!=='table'){clear();nodes.clear();items=[];felt='';key='table'}
   const seat=room?.id+':'+game;if(seat!==room0){room0=seat;felt=''}table(game,s,p,selection)}
  if(grid){
   reels(grid);
   if(game==='slots'&&s?.rounds[p]!==priorRound){priorRound=s?.rounds[p];if(priorRound)animate('reels')}
   if(spinning){
    hyper.injectAxiomTelemetry({targetKelvin:6800,angularMultiplier:8});
    objects.forEach((o,i)=>o.rotation.x=Math.sin(performance.now()*.042+i)*.36);
   }
   else if(!spin){objects.forEach(o=>o.rotation.x=0);hyper.injectAxiomTelemetry({})}
  }
  cancelAnimationFrame(raf);render(performance.now());return true
 };
 return draw;
};
