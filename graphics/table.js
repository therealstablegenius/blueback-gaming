// Adapted from therealstablegenius/blueback3dengine b64e1a1193a0d06ccdb7073ea4675ad0b1ab6c29.
// Visual-only adapter. Render the server projection, never infer an opponent's cards.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {AxiomHyperEngine} from './AxiomHyperEngine.js';
import {AxiomRenderEngine} from './AxiomRenderEngine.js';
import {createCabinetReels} from './cabinet-reels.js';
import {buildRouletteWheel} from './roulette-wheel.js';
import {createDieGeometry} from './dice-model.js';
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
 c.fillStyle='#e4dfd1';c.fillRect(0,0,512,512);
 if(typeof v!=='number')return;
 const suit='♠♥♦♣'[Math.floor(v/13)],rank='A23456789TJQK'[v%13].replace('T','10');
 c.fillStyle='♥♦'.includes(suit)?'#a51e30':'#151b21';
 c.save();c.scale(1.55,1);
 const corner=()=>{c.font='bold 80px Georgia';c.fillText(rank,47,51);c.font='60px Georgia';c.fillText(suit,47,110)};
 corner();c.font='184px Georgia';c.fillText(suit,512/3.1,256);
 c.translate(512/1.55,512);c.rotate(Math.PI);corner();c.restore();
}
// Original Rummy-family print, drawn on metric-proportioned neutral paper.
// Dual indices remain readable while the central pips distinguish rank.
// Court cards use an original mirrored rank/suit motif, not licensed artwork.
function tunkPrint(c,v){
 const suit='♠♥♦♣'[Math.floor(v/13)],rank=v%13+1,label=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][rank];
 c.fillStyle='#eee8da';c.fillRect(0,0,512,512);
 c.save();c.scale(1.4,1);
 const W=512/1.4,ink='♥♦'.includes(suit)?'#9c2131':'#16222c';
 c.strokeStyle='#bfb6a3';c.lineWidth=1.6;c.strokeRect(8,7,W-16,498);
 c.fillStyle=ink;
 const index=()=>{c.font='bold '+(rank===10?76:91)+'px Georgia';c.fillText(label,51,48);c.font='64px Georgia';c.fillText(suit,51,108)};
 index();c.translate(W,512);c.rotate(Math.PI);index();c.rotate(-Math.PI);c.translate(-W,-512);
 const x=W/2,pip=(xx,y,size=58,flip=false)=>{c.save();c.translate(xx,y);if(flip)c.rotate(Math.PI);c.font=size+'px Georgia';c.fillText(suit,0,0);c.restore()};
 if(rank===1)pip(x,256,164);
 else if(rank<=10){
  const rows=[[2,[256]],[3,[178,256,334]],[4,[165,347]],[5,[165,347]],[6,[150,256,362]],[7,[150,256,362]],[8,[150,256,362]],[9,[140,217,295,372]],[10,[140,217,295,372]]];
  if(rank<=3){for(const y of rank===2?[165,347]:rows[rank-2][1])pip(x,y,78,y>256)}
  else {
   const ys=rows[rank-2][1];for(const y of ys){pip(x-62,y,65,y>256);pip(x+62,y,65,y>256)}
   if(rank===5||rank===9)pip(x,256,60);
   if(rank===7||rank===8||rank===10)pip(x,190,60);
   if(rank===8||rank===10)pip(x,322,60,true);
  }
 }else{
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(x-69,126,138,260);
  c.font='bold 104px Georgia';c.fillText(label,x,205);
  pip(x,318,91,true);
 }
 c.restore();
}
const rummyTable=game=>game==='tunk'||game==='pitty-pat';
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
 // Keep the proven compact tier as the default until physical GPU profiling
 // clears the full PBR tier. Capture the opt-in at mount: room creation
 // replaces the URL with its room ID without reloading this renderer.
 const qualityHigh=new URLSearchParams(location.search).get('quality')==='high';
 // Geometric recesses stay present at both tiers. Use the less expensive
 // direct-light shader by default; full metallic/roughness IBL is opt-in.
 const diceMaterial=qualityHigh?new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.31}):
  new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x323232});
 // The machine has its own read-only renderer; shared table game geometry is unchanged.
 let cabinet=null;
 if(host.closest('.canvas-frame')){
  const coarse=matchMedia('(pointer: coarse)').matches,gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const software=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  const requested=new URLSearchParams(location.search).get('quality');
  const detail=requested==='high'||(requested!=='low'&&!coarse&&!software);
  // A modest lower-cost fallback for software GPUs/touch. The print still
  // responds to the existing scene lights, using diffuse instead of full PBR.
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,detail ? 1.5 : software ? .85 : 1));
  renderer.toneMappingExposure=.84;
  const lights=scene.children.filter(o=>o.isDirectionalLight);
  if(lights[0]){lights[0].intensity=1.0;lights[0].position.set(-1.5,4,4)}
  if(lights[1]){lights[1].intensity=.22;lights[1].color.setHex(0xffe7c5)}
  // Low-detail Lambert ink needs diffuse fill because it has no IBL.
  if(!detail)scene.add(new T.AmbientLight(0xfff4e0,1.65));
  cabinet=createCabinetReels(group,{detail});
 }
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
 let rummyFrame=null,key='',objects=[],spin=null,began=0,raf=0,width=5,height=2,rotor=null,endAngle=0,priorRound=-1,lastDiceRoom=null,lastDiceRoll=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function render(now){
  if((cabinet||rummyFrame)&&renderer.getContext().isContextLost())return;
  const angle=hyper._stepDeterministicPhysics(now);
  if(spin){
   const t=reduce.matches?1:Math.min(1,Math.max(0,(now-began)/850));
   if(rotor)rotor.rotation.z=endAngle+tau*2*(1-t)**3;
   else objects.forEach((o,i)=>{const q=Math.min(1,t*1.35/(1+i*.055));o.rotation.x=(o.userData.restX??0)+(o.userData.flatDeal?0:(1-q)**2*(spin==='reels'?tau:spin==='dice'?-tau:-1));o.position.z=o.userData.z+.13*Math.sin(q*Math.PI)});
   if(t<1)raf=requestAnimationFrame(render);else{spin=null;hyper.injectAxiomTelemetry({})}
  }
  group.rotation.y=spin&&!reduce.matches?Math.sin(angle)*.025:0;
  renderer.render(scene,camera);
 }
 function resize(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=cabinet?16:30;
  camera.position.set(0,0,Math.max((cabinet?.width||width)/camera.aspect,cabinet?.height||height)/(cabinet?2*Math.tan(camera.fov*Math.PI/360):.5359)+.36);
  camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 }
 const observer=new ResizeObserver(()=>{resize();if(!spin)render(performance.now())});observer.observe(host);
 renderer.domElement.addEventListener('webglcontextlost',()=>{document.body.classList.remove('rendered');cancelAnimationFrame(raf)});
 if(cabinet)renderer.domElement.addEventListener('webglcontextrestored',()=>requestAnimationFrame(()=>{if(key&&!renderer.getContext().isContextLost()){render(performance.now());document.body.classList.add('rendered')}}));
 else renderer.domElement.addEventListener('webglcontextrestored',()=>requestAnimationFrame(()=>{if(rummyFrame&&!renderer.getContext().isContextLost())window.stageFrame?.(rummyFrame)}));
 const ray=new T.Raycaster();
 renderer.domElement.addEventListener('click',e=>{
  const rect=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  const first=ray.intersectObjects(objects,false)[0];
  if(first)window.stagePick?.(objects.indexOf(first.object));
 });
 function clear(){
  group.traverse(o=>o.geometry?.dispose());group.clear();objects=[];rotor=null;spin=null;cancelAnimationFrame(raf);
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
 const rouletteCompact=()=>!qualityHigh;
 function wheelScene(n){
  rotor=buildRouletteWheel({mesh,group,pbrArt,art,metal,ivory,wheel,number:n,compact:rouletteCompact()});
  endAngle=wheel.indexOf(n??0)*tau/37;rotor.rotation.z=endAngle;
 }
 function table(game,s,p,selection){
  box(5.4,2.07,.22,metal,0,0,-.32);
  // Compact tier uses a neutral authored diffuse baize approximation; the
  // full tier shades the same weave under the existing environment.
  const rouletteFelt=game==='roulette'&&rouletteCompact()?art:pbrArt;
  const felt=(rummyTable(game)||['blackjack','dominoes','roulette','craps'].includes(game))?null:art('felt'+game,c=>{const g=c.createRadialGradient(255,215,55,256,256,320);g.addColorStop(0,game==='baccarat'?'#852134':'#07624f');g.addColorStop(1,'#060f12');c.fillStyle=g;c.fillRect(0,0,512,512);c.strokeStyle='#ddb56f';c.strokeRect(10,16,492,480)});
  const surface=rummyTable(game)?(qualityHigh?pbrArt:art)('rummy-felt:'+game+':'+qualityHigh,c=>{
   c.fillStyle=game==='tunk'?'#493926':'#382640';c.fillRect(0,0,512,512);
   c.fillStyle='#ffffff0a';for(let a=0;a<512;a+=4)c.fillRect(a,0,1,512);
   c.fillStyle='#00000012';for(let a=0;a<512;a+=4)c.fillRect(0,a,512,1);
   c.strokeStyle=game==='tunk'?'#bca36a':'#ae89bb';c.lineWidth=2;c.strokeRect(10,16,492,480);
  },.96):game==='blackjack'?pbrArt('blackjack-felt-v1',c=>{
   c.fillStyle='#103225';c.fillRect(0,0,512,512);
   // Small deterministic woven threads; no external texture or baked glare.
   c.fillStyle='#ffffff0d';for(let a=0;a<512;a+=4)c.fillRect(a,0,1,512);
   c.fillStyle='#00000012';for(let a=0;a<512;a+=4)c.fillRect(0,a,512,1);
   c.strokeStyle='#b99e62';c.lineWidth=2;c.strokeRect(10,16,492,480);
  },.96):game==='dominoes'?pbrArt('domino-felt-v1',c=>{
   c.fillStyle='#352a22';c.fillRect(0,0,512,512);
   c.fillStyle='#ffffff0b';for(let a=0;a<512;a+=4)c.fillRect(a,0,1,512);
   c.fillStyle='#00000018';for(let a=0;a<512;a+=4)c.fillRect(0,a,512,1);
   c.strokeStyle='#8c6845';c.lineWidth=3;c.strokeRect(10,16,492,480);
  },.94):game==='roulette'?rouletteFelt(rouletteCompact()?'roulette-baize-low-v1':'roulette-baize-v1',c=>{
   c.fillStyle='#432431';c.fillRect(0,0,512,512);
   c.fillStyle='#ffffff08';for(let a=0;a<512;a+=4)c.fillRect(a,0,1,512);
   c.fillStyle='#00000018';for(let a=0;a<512;a+=4)c.fillRect(0,a,512,1);
   c.strokeStyle='#b99e62';c.lineWidth=2;c.strokeRect(10,16,492,480);
  },.95):game==='craps'?art('craps-baize-v1',c=>{
   c.fillStyle='#482b35';c.fillRect(0,0,512,512);
   c.fillStyle='#ffffff0b';for(let a=0;a<512;a+=4)c.fillRect(a,0,1,512);
   c.fillStyle='#00000017';for(let a=0;a<512;a+=4)c.fillRect(0,a,512,1);
   c.strokeStyle='#b99e62';c.lineWidth=2;c.strokeRect(10,16,492,480);
  }):felt;
  mesh(new T.PlaneGeometry(5.26,1.98),surface,0,0,-.19);
  if(game==='roulette')return wheelScene(s?.number);
  if(game==='craps'&&!qualityHigh)group.add(new T.HemisphereLight(0xfff3e0,0x8e7774,1.3));
  const tiles=game==='dominoes',dice=game==='craps';
  const values=dice?(s?s.dice||[1,1]:[5,3]):tiles?s?.hand||[[6,6],[5,3],[4,1],[2,2],[6,3]]:
   game==='solitaire'?s?.board?.tableau.map(t=>t.cards.at(-1)).filter(v=>v!=null)||[0,12,24,36]:
   game==='baccarat'&&s?[...(s.player||[]),...(s.banker||[])]:s?.hand||s?.hands?.[p]||[0,25,37,49,9];
  const w=Math.min(dice?1.15:tiles?.71:.88,4.95/values.length),h=dice?w:tiles?w*1.92:rummyTable(game)?w*.94*1.4:w*1.55;
  values.forEach((v,i)=>{
   const x=(i-(values.length-1)/2)*(dice?1.43:w),sel=selection?.includes(i);
   if(dice){
    // The largest visible face is the supplied result, never a guessed roll.
    const o=mesh(createDieGeometry(v,{size:.97,detail:qualityHigh}),diceMaterial,x,0,.49);
    o.rotation.set(.22,i%2?.34:-.34,i%2?-.10:.10);
    o.userData.restX=o.rotation.x;o.userData.z=o.position.z;objects.push(o);return;
   }
   if(rummyTable(game)&&Number.isInteger(v)&&v>=0&&v<52){
    const cw=w*.94,shape=roundedCard(cw,h),thickness=cw*.0048;
    const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:4});
    geo.translate(0,0,-thickness/2);
    // Keep the pickable parent and object index exactly as before; visual
    // print is a child, not a second clickable card. Avoid dipping under
    // the cloth during the existing deal animation.
    const z=-.172,o=mesh(geo,stock,x,sel?.16:0,z);
    o.userData={z,flatDeal:true};objects.push(o);
    const print=new T.ShapeGeometry(shape,4),positions=print.attributes.position,uv=print.attributes.uv;
    for(let j=0;j<positions.count;j++)uv.setXY(j,positions.getX(j)/cw+.5,positions.getY(j)/h+.5);
    mesh(print,(qualityHigh?pbrArt:art)('rummy-print-v1:'+v+':'+qualityHigh,c=>tunkPrint(c,v),.78),0,0,thickness/2+.0005,o);
    if(sel){
     const edge=roundedCard(cw*1.045,h*1.035);
     // Non-pickable selected backing; no result inference or rank changes.
     mesh(new T.ShapeGeometry(edge,4),art('rummy-selected',c=>{c.fillStyle='#e4bb62';c.fillRect(0,0,512,512)}),0,0,-thickness/2-.001,o);
    }
    return;
   }
   if(game==='blackjack'&&typeof v==='number'){
    const cw=w*.94,shape=roundedCard(cw,h),thickness=cw*.007;
    const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:5});
    geo.translate(0,0,-thickness/2);
    const shadow=mesh(new T.PlaneGeometry(cw*1.21,h*1.21),cardContact(),x+.013,-.014,-.186);
    shadow.rotation.z=-x*.06;
    const o=mesh(geo,stock,x,0,-.177);o.rotation.y=.005;o.rotation.z=-x*.06;o.userData.z=-.177;objects.push(o);
    const print=new T.ShapeGeometry(shape,5),positions=print.attributes.position,uv=print.attributes.uv;
    for(let j=0;j<positions.count;j++)uv.setXY(j,positions.getX(j)/cw+.5,positions.getY(j)/h+.5);
    mesh(print,pbrArt('blackjack-print-v1:'+v,c=>blackjackPrint(c,v),.73),0,0,thickness/2+.0005,o);
    return;
   }
   if(tiles){
    const tw=w*.94,depth=tw*.27,shape=roundedCard(tw*.94,h*.97);
    const o=box(tw,h,depth,sel?metal:stock,x,sel?.16:0,-.19+depth/2+.01);
    o.rotation.y=.025;o.userData.z=o.position.z;objects.push(o);
    const print=new T.ShapeGeometry(shape,5),positions=print.attributes.position,uv=print.attributes.uv;
    for(let j=0;j<positions.count;j++)uv.setXY(j,positions.getX(j)/(tw*.94)+.5,positions.getY(j)/(h*.97)+.5);
    mesh(print,pbrArt('domino-print-v1:'+v.join('-'),c=>dominoPrint(c,v),.67),0,0,depth/2+.001,o);
    return
   }
   const o=box(w*.94,h,.12,sel?metal:ivory,x,sel?.16:0,0);
   o.rotation.y=.025;o.rotation.z=tiles?0:-x*.06;
   o.userData.z=0;objects.push(o);
   const mat=art('card'+v,c=>face(c,v));
   mesh(new T.PlaneGeometry(w*.87,h*.95),mat,0,0,.062,o);
  })
 }
 return ({game,grid,room,selection,spinning,winning,paylines})=>{
  if(cabinet){cabinet.update({grid,spinning,winning,paylines});if(!key){key='cabinet';resize()}if(renderer.getContext().isContextLost())return false;render(performance.now());return;}
  const p=room?.seat,s=room?.state;
  // A lost WebGL context must not hide the canonical accessible 2D controls.
  // Cache only the latest visible projection for this pair of games.
  if(rummyTable(game)){
   rummyFrame={game,grid,room,selection,spinning,winning,paylines};
   host.dataset.rummyPreview=String(!s);
   if(renderer.getContext().isContextLost())return false;
  }else{rummyFrame=null;delete host.dataset.rummyPreview;}

  if(game==='slots')grid=s?.last[p]?.grid||[['SEVEN'],['BAR'],['CHERRY']];
  // A readiness/contract update is not a roll. Keep the same settled
  // model until the authoritative dice or roll counter changes. A double
  // repeated on the next real roll still gets the existing settle window.
  const dice=game==='craps',diceRolled=dice&&room?.id===lastDiceRoom&&s?.rolls>lastDiceRoll;
  const next=game+':'+(grid?grid.length:dice?JSON.stringify([room?.id,s?.rolls,s?.dice]):JSON.stringify([room?.id,room?.version,selection]));
  if(next!==key){clear();key=next;resize();if(!grid){table(game,s,p,selection);if(dice?diceRolled:s&&!selection?.length)animate(dice?'dice':'deal')}}
  lastDiceRoom=dice?room?.id:null;lastDiceRoll=dice?(s?.rolls??0):0;
  if(grid){
   reels(grid);
   if(game==='slots'&&s?.rounds[p]!==priorRound){priorRound=s?.rounds[p];if(priorRound)animate('reels')}
   if(spinning){
    hyper.injectAxiomTelemetry({targetKelvin:6800,angularMultiplier:8});
    objects.forEach((o,i)=>o.rotation.x=Math.sin(performance.now()*.042+i)*.36);
   }
   else if(!spin){objects.forEach(o=>o.rotation.x=0);hyper.injectAxiomTelemetry({})}
  }
  cancelAnimationFrame(raf);render(performance.now())
 }
};
