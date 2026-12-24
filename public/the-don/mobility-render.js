// Original low-poly fleet and fictional scenery; no maps or real aircraft systems.
import * as T from '../casino-floor/three.module.js';
const mat=(color,roughness=.7,metalness=.2,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.7:0});
const part=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);g.add(a);return a};
const box=(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(g,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const oval=(g,m,x,y,z,w,h,d)=>{const a=part(g,new T.SphereGeometry(1,12,8),m,x,y,z);a.scale.set(w,h,d);return a};
const tube=(g,m,x,y,z,r1,r2,l,rx=0,rz=0)=>part(g,new T.CylinderGeometry(r1,r2,l,10),m,x,y,z,rx,0,rz);
const loop=(g,m,x,y,z,r,t=.1,rx=0)=>part(g,new T.TorusGeometry(r,t,6,24),m,x,y,z,rx);
const wing=(g,m,x,y,z,w,d,sign=1)=>{const pts=new T.Shape();pts.moveTo(0,0);pts.lineTo(sign*w,-d*.65);pts.lineTo(sign*w*.8,-d);pts.lineTo(0,-d*.65);pts.closePath();const geo=new T.ExtrudeGeometry(pts,{depth:.12,bevelEnabled:false});geo.rotateX(-Math.PI/2);return part(g,geo,m,x,y,z)};
export function aircraft(c){
 const g=new T.Group(),shell=mat(c.paint,.45,.44),dark=mat(0x202f35,.78,.15),glass=mat(0x6ab2c9,.22,.35),light=mat(0x85e4d4,.4,.2,0x52cbb2);g.userData.spin=[];
 const spinner=(x,y,z,r)=>{const q=new T.Group();q.position.set(x,y,z);g.add(q);box(q,dark,0,0,0,r*2,.07,.14);box(q,light,0,0,0,.12,.07,r*2);g.userData.spin.push(q)};
 const wings=(w,d,y=0)=>{wing(g,shell,0,y,.4,w,d,1);wing(g,shell,0,y,.4,w,d,-1)};
 switch(c.style){
 case 'jet':case 'delta':case 'cargo':
  oval(g,shell,0,0,0,c.style==='cargo'?1.1:.65,.6,c.style==='cargo'?3.7:3.1);
  oval(g,glass,0,.48,-1.1,.45,.38,.8);wings(c.style==='cargo'?4.8:c.style==='delta'?3.5:3.1,2.8,.05);
  for(const x of [-.8,.8]){oval(g,dark,x,-.1,1.0,.35,.35,1.15);box(g,shell,x,.65,2.0,.18,1.2,.85,0,0,x*.25);box(g,light,x,-.15,2.0,.18,.16,.1)}
  break;
 case 'rotor':case 'tandem':
  oval(g,shell,0,0,-.2,1.25,.95,2.3);oval(g,glass,0,.2,-1.3,.95,.58,.85);box(g,shell,0,0,2.4,.45,.45,3.1);
  for(const x of [-.95,.95])box(g,dark,x,-1,0,.14,.14,3.2);
  spinner(0,1.05,c.style==='tandem'?-1:0,3);if(c.style==='tandem')spinner(0,1.1,1.6,2.7);else box(g,shell,0,.6,3.6,.18,1.1,.7);break;
 case 'wing':case 'glider':case 'canopy':
  oval(g,shell,0,0,0,.35,.45,1.45);wings(c.style==='glider'?3.5:2.3,c.style==='canopy'?2.3:1.6,c.style==='canopy'?.8:0);
  box(g,dark,0,-.45,0,.7,.4,.8);if(c.style==='canopy')for(const x of [-.7,.7])box(g,dark,x,.25,0,.08,1.1,.08);break;
 case 'bike':case 'sled':case 'board':case 'trike':
  oval(g,shell,0,0,0,.47,.32,1.5);box(g,dark,0,.3,.2,.45,.22,.6);
  for(const x of [-.75,.75]){oval(g,dark,x,-.05,.15,.3,.21,.95);box(g,light,x,-.05,1,.23,.14,.1)}
  if(c.style==='trike')oval(g,shell,0,-.24,-1.1,.36,.27,.36);if(c.style==='board')box(g,shell,0,-.28,0,1.65,.15,2.5);break;
 case 'pod':case 'ring':case 'twin':
  oval(g,shell,0,0,0,.8,.55,1.15);oval(g,glass,0,.42,-.25,.56,.36,.65);
  if(c.style==='ring'){loop(g,dark,0,0,0,1.55,.23,Math.PI/2);spinner(0,.12,0,1.3)}
  else for(const x of [-1.2,1.2]){loop(g,shell,x,.1,0,.65,.17,Math.PI/2);spinner(x,.12,0,.55)}break;
 case 'hover':
  oval(g,dark,0,-.23,0,1.7,.45,2.5);box(g,shell,0,.24,.1,2.7,.45,3.9);box(g,glass,0,.8,-.65,1.7,.65,1.2);
  for(const x of [-.85,.85]){loop(g,shell,x,1.05,1.4,.64,.17);box(g,light,x,1.05,1.43,.13,1.05,.12)}break;
 case 'kart':
  box(g,shell,0,.28,0,1.5,.42,2.6);box(g,dark,0,.65,.4,.8,.5,.8);
  for(const x of [-.91,.91])for(const z of [-.88,.88])tube(g,dark,x,.2,z,.42,.42,.32,0,Math.PI/2);
  // Stylized, fictional pulse prop; no real weapon dimensions, mechanics or aiming instructions.
  box(g,dark,0,1.01,-.2,.5,.28,.6);box(g,shell,0,1.04,-.75,.3,.22,.65);box(g,light,0,1.04,-1.08,.19,.13,.08);
  if(c.id==='shieldkart')box(g,shell,0,.8,-.7,1.35,.65,.13,0,0,0);break;
 case 'sub':
  oval(g,shell,0,0,0,1.1,1,3.5);box(g,shell,0,1.05,.1,.75,.9,1.0);box(g,dark,0,1.7,.1,.14,.65,.14);
  for(const x of [-1.2,1.2]){box(g,shell,x,0,1.85,.85,.14,1.2);oval(g,light,x*.6,-.1,-2.05,.17,.17,.12)}
  loop(g,dark,0,0,2.95,.62,.12);break;
 }
 return g;
}
function dispose(root){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.add(m)});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.clear()}
export class MobilityRenderer{
 constructor(host){
  this.host=host;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;host.append(this.renderer.domElement);
  this.renderer.domElement.setAttribute('aria-label','3D fictional mobility simulation');this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(66,1,.1,1100);this.scene.add(this.camera);this.root=new T.Group();this.scene.add(this.root);this.station=new T.Group();this.camera.add(this.station);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
 }
 resize(){const w=Math.max(this.host.clientWidth,1),h=Math.max(this.host.clientHeight,1);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 setup(s){
  dispose(this.root);dispose(this.station);
  const cave=s.craft.kind==='land',sub=s.craft.kind==='sub',surf=s.craft.kind==='surface';
  const sky=cave?0x15232a:sub?0x123a4d:0x9bbed0;
  this.scene.background=new T.Color(sky);this.scene.fog=new T.Fog(sky,cave?35:sub?40:190,cave?340:sub?180:850);
  const hemi=new T.HemisphereLight(cave?0xa9c9cf:0xe8f1f6,cave?0x3c2d25:0x5a6956,cave?1.9:2.8);this.root.add(hemi);
  const sun=new T.DirectionalLight(sub?0x94cce0:0xffe2b7,2.3);sun.position.set(40,95,25);this.root.add(sun);this.sun=sun;
  const ground=mat(cave?0x504a40:sub?0x476b6b:surf?0x356d82:0x847e64,.86,.1);
  box(this.root,ground,0,sub?-67:-.8,-250,740,1,900);
  this.gateMeshes=[];const gateMat=mat(0xc3f7dc,.45,.15,0x57ad90);
  for(const g of s.gates){const ring=loop(this.root,gateMat,g.x,g.y,g.z,g.r,cave?.7:.52);this.gateMeshes.push(ring)}
  if(cave){
    const rock=mat(s.cave.color,.92,.05),metal=mat(0x374b52,.6,.44),glow=mat(0x99eed8,.45,.2,0x65d5c6);
    for(let i=0;i<10;i++){
      const z=-i*58-26;for(const sign of [-1,1]){
       const x=sign*(63+(i%3)*4);const wall=oval(this.root,rock,x,20,z,24,29,35);wall.rotation.z=sign*.12;
       // Expansive fictional operations halls with raised decks and stacks, not real facility plans.
       box(this.root,metal,sign*31,3,z,25,6,24);box(this.root,glow,sign*31,6.2,z,18,.18,4);
       for(let j=0;j<3;j++){box(this.root,metal,sign*(23+j*7),10,z-7,4,8,5);box(this.root,glow,sign*(23+j*7),13,z-4.4,2.8,1.3,.15)}
       tube(this.root,metal,sign*49,17,z,1.5,2.3,31);
      }
      const roof=oval(this.root,rock,0,41,z,85,12,36);roof.rotation.z=(i%2?.07:-.07);
      box(this.root,glow,0,34,z,30,.28,.45);
      box(this.root,metal,0,0.05,z,105,.12,1.2);
    }
  }else if(sub){
    const reef=mat(0x557b75,.84),light=mat(0x99dcea,.6,.1,0x71b7ca);
    for(let i=0;i<40;i++){const x=((i*47)%220)-110,z=-18-i*16;oval(this.root,reef,x,-59,z,5+(i%6),4+i%5,6);if(i%3===0)oval(this.root,light,x,-49-i%7,z,0.5,0.5,0.5)}
  }else{
    const terrain=mat(surf?0x7e9277:0x968b71,.95),cloud=mat(0xe0eef0,.9);
    for(let i=0;i<30;i++){const x=(i%2?1:-1)*(125+(i*37)%160),z=-i*29;const h=surf?8+i%5:15+(i*13)%45;part(this.root,new T.ConeGeometry(18+(i%6)*4,h,7),terrain,x,h*.5,z);}
    if(!surf)for(let i=0;i<16;i++){const x=((i*47)%320)-160;oval(this.root,cloud,x,104+((i*17)%35),-i*39-35,14+(i%4)*6,4,8)}
    if(surf){const wake=mat(0x8abbbd,.55);for(let i=0;i<26;i++)box(this.root,wake,(i*23)%140-70,.01,-i*25,12,.04,.2)}
  }
  this.player=aircraft(s.craft);this.wing=aircraft(s.craft);this.root.add(this.player,this.wing);
  const frame=mat(0x222e33,.55,.3),trim=mat(s.craft.paint,.55,.38),screen=mat(0x65bdb2,.45,.15,0x25967c);
  const open=s.craft.station==='open flight deck',remote=s.craft.station==='remote station';
  // Camera-local instrument shroud, canopy pillars and visible stick. Distinct station layouts follow the vehicle class.
  box(this.station,frame,0,-.64,-1.12,2.7,.35,.44,-.12);
  box(this.station,trim,0,-.45,-1.25,2.5,.075,.12);
  for(const x of [-.55,.55]){box(this.station,screen,x,-.57,-.85,.46,.18,.06,-.14);box(this.station,frame,x,-.35,-1.3,.53,.1,.08)}
  if(!open){for(const sign of [-1,1])box(this.station,frame,sign*1.16,.15,-1.45,.10,1.1,.12,0,0,sign*.22);box(this.station,trim,0,.68,-1.48,2.6,.09,.1)}
  if(remote||sub){box(this.station,frame,0,-.24,-1.23,1.1,.13,.08);for(const x of [-.38,0,.38])box(this.station,screen,x,-.25,-1.16,.25,.045,.02)}
  this.aux=loop(this.root,mat(0x9be9df,.45,.2,0x6ae1d3),0,0,0,5,.12);this.aux.visible=false;
  this.pulse=new T.Group();const pulseMat=mat(0x86d4dd,.4,.15,0x62d4df);for(let i=0;i<3;i++)oval(this.pulse,pulseMat,0,0,-i*1.4,.09,.09,.45);this.root.add(this.pulse);this.pulse.visible=false;
  this.render(s);
 }
 render(s){
  for(const [obj,p] of [[this.player,s.player],[this.wing,s.wing]]){obj.position.set(p.x,p.y,p.z);obj.rotation.set(s.pitch*.5,0,s.bank*.7);for(const a of obj.userData.spin)a.rotation.y=s.time*9}
  const first=s.view==='station';this.player.visible=!first;this.station.visible=first;
  if(first){this.camera.position.set(s.player.x,s.player.y+.45,s.player.z-.25);this.camera.rotation.set(s.pitch*.25,0,s.bank*.35)}
  else{this.camera.position.set(s.player.x,s.player.y+7,s.player.z+17);this.camera.lookAt(s.player.x,s.player.y+1,s.player.z-15)}
  for(let i=0;i<this.gateMeshes.length;i++)this.gateMeshes[i].visible=i>=s.gate;
  this.sun.intensity=s.lights?2.3:.65;this.pulse.visible=s.auxTime>0&&s.craft.kind==='land';this.pulse.position.set(s.player.x,s.player.y+1,s.player.z-5-(.8-s.auxTime)*8);this.aux.material.color.setHex(s.auxMode==='rescue'?0xf4bc7d:0x9be9df);this.aux.visible=s.auxTime>0&&s.craft.kind!=='land';this.aux.position.set(s.player.x,s.player.y,s.player.z-8);this.aux.scale.setScalar(1+(1-s.auxTime/.8)*2);
  this.renderer.render(this.scene,this.camera);
 }
 close(){this.observer.disconnect();dispose(this.root);dispose(this.station);this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}
