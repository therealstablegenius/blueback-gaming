/* THE HOLLER — reusable procedural 3D scenery and character art.
 * Blueback-owned cave/dungeon modules are imported by game.js.
 */
import * as T from './vendor/three.module.js';
import {makeCorrugatedRust} from './rust.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function rng(seed){return ()=>{seed|=0;seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const C=(w=256,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function texture(kind){
 const c=C(),g=c.getContext('2d'),r=rng(7481+kind.length*23);
 const color=kind==='iron'?[86,65,50]:kind==='brick'?[100,65,53]:kind==='wood'?[67,49,35]:kind==='road'?[34,39,37]:[99,96,85];
 const img=g.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,macro=Math.sin(x*.051+Math.cos(y*.039)*2.2)*Math.cos(y*.064)*21,noise=(r()-.5)*50,detail=Math.sin(y*.33+Math.cos(x*.075)*4)*5;for(let k=0;k<3;k++)img.data[i+k]=Math.max(0,Math.min(255,color[k]+macro+noise+detail));img.data[i+3]=255}
 g.putImageData(img,0,0);
 if(kind==='brick'){g.strokeStyle='#352c25';g.lineWidth=4;for(let y=0;y<256;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();for(let x=(y%64?0:32);x<256;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}}
 if(kind==='iron'){for(let x=0;x<256;x+=13){g.fillStyle='#ffffff13';g.fillRect(x,0,3,256);g.fillStyle='#00000046';g.fillRect(x+5,0,4,256)}}
 if(kind==='wood'){for(let x=0;x<256;x+=23){g.fillStyle='#0000005b';g.fillRect(x,0,2,256);for(let y=0;y<256;y+=30){g.strokeStyle='#09080140';g.beginPath();g.moveTo(x+4,y);g.lineTo(x+17,y+23);g.stroke()}}}
 if(kind==='road'||kind==='stone'){for(let i=0;i<35;i++){let x=r()*256,y=r()*256;g.strokeStyle='#1719139a';g.lineWidth=.7+r()*1.4;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*36;y+=(r()-.5)*36;g.lineTo(x,y)}g.stroke()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function palette(){const stone=texture('stone'),iron=texture('iron'),brick=texture('brick'),wood=texture('wood'),road=texture('road');road.repeat.set(7,11);const cave=texture('stone');cave.repeat.set(8,12);return {
 corrugated:makeCorrugatedRust(),
 caveFloor:new T.MeshStandardMaterial({color:0x77796c,map:cave,bumpMap:cave,bumpScale:.16,roughness:.53,metalness:.12}),
 stone:new T.MeshStandardMaterial({color:0xb6b0a0,map:stone,bumpMap:stone,bumpScale:.22,roughness:.84}),
 road:new T.MeshStandardMaterial({color:0x909586,map:road,bumpMap:road,bumpScale:.045,roughness:.37,metalness:.25}),
 iron:new T.MeshStandardMaterial({color:0x957a63,map:iron,bumpMap:iron,bumpScale:.12,metalness:.64,roughness:.68}),
 brick:new T.MeshStandardMaterial({color:0xb9a397,map:brick,bumpMap:brick,bumpScale:.11,roughness:.81}),
 wood:new T.MeshStandardMaterial({color:0xb1a392,map:wood,bumpMap:wood,bumpScale:.06,roughness:.85}),
 black:new T.MeshStandardMaterial({color:0x141616,roughness:.47,metalness:.12}),
 bone:new T.MeshStandardMaterial({color:0xa89976,roughness:.9,bumpMap:stone,bumpScale:.025}),
 bronze:new T.MeshStandardMaterial({color:0x8b7142,metalness:.82,roughness:.37}),
 ash:new T.MeshStandardMaterial({color:0x79766b,roughness:.8}),
 cloth:new T.MeshStandardMaterial({color:0x1e2523,roughness:.9}),
 skin:new T.MeshStandardMaterial({color:0xa18971,roughness:.86}),
 red:new T.MeshStandardMaterial({color:0x743f36,roughness:.85}),
 glass:new T.MeshStandardMaterial({color:0x122423,metalness:.8,roughness:.14,transparent:true,opacity:.86}),
 flame:new T.MeshBasicMaterial({color:0xffa048}),white:new T.MeshBasicMaterial({color:0xe8d6a5}),
 ember:new T.MeshBasicMaterial({color:0xf34617}),
 cyan:new T.MeshBasicMaterial({color:0x81a6a4})}}
export function add(p,g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);a.castShadow=true;a.receiveShadow=true;p.add(a);return a}
const BOX=new T.BoxGeometry(1,1,1),BALL=new T.SphereGeometry(1,14,10),ROCK=new T.IcosahedronGeometry(1,2),CONE=new T.ConeGeometry(1,1,9),CYL=new T.CylinderGeometry(1,1,1,16);
export const box=(p,m,x,y,z,sx,sy,sz)=>add(p,BOX,m,x,y,z,sx,sy,sz);
const sphere=(p,m,x,y,z,sx,sy,sz)=>add(p,BALL,m,x,y,z,sx,sy,sz);
const cy=(p,m,x,y,z,r,h,r2=r)=>add(p,new T.CylinderGeometry(r2,r,h,16),m,x,y,z);
export function beam(p,m,a,b,r=.07){const d=b.clone().sub(a);const q=add(p,CYL,m,0,0,0,r,d.length(),r);q.position.copy(a).add(b).multiplyScalar(.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return q}
export function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function rock(p,m,x,y,z,sx,sy,sz,r){const mesh=add(p,ROCK,m,x,y,z,sx,sy,sz);mesh.rotation.set(r()*.8,r()*Math.PI,r()*.4);return mesh}
export function chain(p,m,a,b,num=12){const d=b.clone().sub(a),len=d.length()/num,tor=new T.TorusGeometry(len*.48,len*.115,5,9);for(let i=0;i<num;i++){const pos=a.clone().lerp(b,i/(num-1)),q=add(p,tor,m,pos.x,pos.y,pos.z);q.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());q.rotateY(i%2*Math.PI/2)}}
export function sign(p,m,words,x,y,z,w=2.6,h=1.0){const s=group(p,x,y,z);box(s,m.wood,0,-1.4,0,.14,3,.14);box(s,m.iron,0,0,0,w+.1,h+.1,.12);const canvas=C(512,192),g=canvas.getContext('2d');g.fillStyle='#8c8b72';g.fillRect(0,0,512,192);g.fillStyle='#262821';g.font='bold 43px Arial';g.textAlign='center';g.textBaseline='middle';words.split('|').forEach((line,i)=>g.fillText(line,256,words.includes('|')?63+i*64:96,480));const r=rng(257);for(let i=0;i<1700;i++){g.fillStyle=r()<.5?'#211b1527':'#fff1c220';g.fillRect(r()*512,r()*192,1+r()*3,1+r()*2)}const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;add(s,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.9}),0,0,.07);return s}
export function lantern(p,m,x,y,z,col=0xffae5a){const g=group(p,x,y,z);cy(g,m.iron,0,0,0,.29,.2);cy(g,m.iron,0,.85,0,.27,.13,.18);sphere(g,m.flame,0,.36,0,.15,.38,.15);for(let i=0;i<6;i++){let a=i*Math.PI/3;beam(g,m.iron,V(Math.cos(a)*.25,.05,Math.sin(a)*.25),V(Math.cos(a)*.22,.85,Math.sin(a)*.22),.028)}return g}
export function brazier(p,m,x,y,z,flames,scale=1){const g=group(p,x,y,z);g.scale.setScalar(scale);cy(g,m.iron,0,.43,0,.43,.85,.44);cy(g,m.black,0,.86,0,.42,.07);const f=group(g,0,.88,0);for(let i=0;i<5;i++){let a=i*1.27;const l=add(f,CONE,i%2?m.ember:m.flame,Math.cos(a)*.19,.34,Math.sin(a)*.19,.16,.9,.18);l.rotation.z=.16*(i-2)}flames.push(f);return g}
export function arch(p,m,x,z,w=3.6,h=5.8){const g=group(p,x,0,z);for(const s of [-1,1]){box(g,m.stone,s*w/2,h*.30,0,.58,h*.60,.72);for(let j=0;j<4;j++)box(g,m.iron,s*w/2,h*.15*j+.28,.05,.74,.16,.8);box(g,m.stone,s*w/2,.2,0,1.1,.4,1.1)}
 const arc=[];for(let i=0;i<=18;i++){const a=Math.PI*i/18;arc.push(V(Math.cos(a)*w/2,h*.6+Math.sin(a)*h*.4,0))}
 for(let i=0;i<arc.length-1;i++){const a=arc[i],b=arc[i+1];beam(g,m.stone,a,b,.3);beam(g,m.iron,a.clone().add(V(0,0,.29)),b.clone().add(V(0,0,.29)),.065)}
 return g}
export function skull(p,m,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);sphere(g,m.bone,0,.25,0,.53,.58,.43);sphere(g,m.bone,0,-.14,.19,.37,.30,.33);for(let i of [-1,1]){sphere(g,m.black,i*.23,.25,.37,.16,.18,.07);sphere(g,m.ember,i*.23,.25,.42,.045,.05,.018)}sphere(g,m.black,0,.02,.45,.10,.15,.04);box(g,m.black,0,-.22,.44,.45,.08,.035);for(let i=0;i<7;i++)box(g,m.bone,(i-3)*.061,-.25,.46,.047,.12,.05);return g}
export function crownSkull(p,m,x,y,z,s=1){const g=skull(p,m,x,y,z,s);for(const k of [-1,1]){const pts=[V(k*.33,.55,0),V(k*.63,.92,0),V(k*.76,1.38,-.09),V(k*.55,1.65,-.2)];for(let i=0;i<pts.length-1;i++)beam(g,m.bone,pts[i],pts[i+1],.13-i*.035)}return g}
export function chalice(p,m,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);cy(g,m.bronze,0,.07,0,.39,.14,.37);cy(g,m.bronze,0,.4,0,.16,.55,.10);
 const pts=[new T.Vector2(.09,.6),new T.Vector2(.3,.66),new T.Vector2(.42,.81),new T.Vector2(.48,1.07),new T.Vector2(.5,1.26),new T.Vector2(.46,1.3),new T.Vector2(.43,1.08),new T.Vector2(.31,.85),new T.Vector2(.10,.65)];add(g,new T.LatheGeometry(pts,36),m.bronze);cy(g,m.black,0,1.12,0,.42,.03);for(let i=0;i<10;i++){const a=i*6.283/10,q=add(g,new T.TorusGeometry(.11,.024,6,12),m.iron,Math.cos(a)*.47,.94,Math.sin(a)*.47);q.rotation.y=a+Math.PI/2}return g}
export function person(p,m,x,y,z,{shade=false,sarah=false,gary=false,boss=false}={}){const g=group(p,x,y,z),body=shade||boss?m.black:sarah?m.red:m.cloth,skin=shade||boss?m.ash:m.skin,width=gary?1.35:1;
 const torso=sphere(g,body,0,1.19,0,.31*width,.43,.21*width);sphere(g,body,0,.83,0,.28*width,.22,.20);const head=shade||boss?skull(g,m,0,1.75,0,.40):sphere(g,skin,0,1.69,0,.16,.23,.17);if(!(shade||boss)){sphere(g,m.black,0,1.8,-.015,.165,.15,.16);for(const k of [-1,1])sphere(g,m.black,k*.065,1.72,.145,.025,.019,.012)}
 const limbs=[];for(const k of [-1,1]){const arm=group(g,k*.31*width,1.48,0);sphere(arm,body,0,-.21,0,.11,.23,.115);sphere(arm,body,0,-.48,0,.095,.20,.09);sphere(arm,skin,0,-.66,0,.077,.09,.07);const leg=group(g,k*.15,.86,0);sphere(leg,body,0,-.2,0,.13,.24,.13);sphere(leg,m.black,0,-.58,0,.10,.24,.10);box(leg,m.black,0,-.82,.06,.16,.12,.23);limbs.push({arm,leg,k})}
 if(boss){g.scale.setScalar(2.5);for(let i=0;i<5;i++){let y=.93+i*.1;for(const k of [-1,1])beam(g,m.bone,V(0,y,.20),V(k*.28,y-.03,.16),.025)}for(const k of [-1,1]){let a=V(k*.14,1.92,0),b=V(k*.28,2.13,-.08);beam(g,m.bone,a,b,.042);beam(g,m.bone,b,V(k*.23,2.32,-.08),.025)}}
 return {g,limbs,torso,animate(t,speed){for(const {arm,leg,k}of limbs){arm.rotation.x=Math.sin(t*7)*k*.42*speed;leg.rotation.x=-Math.sin(t*7)*k*.5*speed}torso.position.y=1.19+Math.sin(t*7)*.025*speed}}}
export function sedan(p,m,x,y,z,gary=false){const g=group(p,x,y,z);
 const bodyMat=new T.MeshStandardMaterial({color:0x55574a,roughness:.53,metalness:.53,map:m.iron.map});box(g,bodyMat,0,.63,0,1.8,.55,4.3);box(g,bodyMat,0,.95,-1.3,1.73,.21,1.4);box(g,bodyMat,0,.96,1.4,1.68,.25,1.1);
 box(g,m.glass,0,1.27,.02,1.64,.6,2.0);box(g,bodyMat,0,1.61,.04,1.72,.14,1.83);
 for(let k of [-1,1]){for(let a of [-1,1]){const w=add(g,new T.CylinderGeometry(.37,.37,.2,18),m.black,k*.95,.37,a*1.36);w.rotation.z=Math.PI/2;const rim=add(g,new T.CylinderGeometry(.19,.19,.21,10),m.iron,k*.96,.37,a*1.36);rim.rotation.z=Math.PI/2}box(g,bodyMat,k*.84,1.27,.03,.05,.68,.12);box(g,m.white,k*.60,.72,-2.16,.44,.24,.045);box(g,m.red,k*.65,.7,2.16,.35,.23,.04)}
 box(g,m.iron,0,.50,-2.17,1.76,.15,.12);box(g,m.black,0,.75,-2.18,.76,.22,.055);box(g,m.iron,0,.5,2.18,1.76,.15,.12);if(gary){let a=person(g,m,.43,.3,.15,{gary:true});a.g.scale.setScalar(.66);a.g.rotation.y=Math.PI}
 return g}
export function dog(p,m,x,y,z){const g=group(p,x,y,z);let body=sphere(g,m.ash,0,.44,0,.26,.25,.58);sphere(g,m.ash,0,.60,.44,.22,.22,.24);sphere(g,m.black,0,.55,.65,.14,.09,.10);for(let k of [-1,1]){add(g,CONE,m.ash,k*.16,.82,.36,.1,.22,.12);for(let d of [-1,1])beam(g,m.ash,V(k*.17,.35,d*.35),V(k*.17,.03,d*.35),.055)}beam(g,m.ash,V(0,.52,-.51),V(0,.75,-.96),.055);
 // Original stray: a flat pad and rounded paw join each existing vertical shin.
 // Keep the stylized torso, stance, pose and materials; only the soles reach y=0.
 for(const k of [-1,1])for(const d of [-1,1]){
  const px=k*.17,pz=d*.35+.035;
  box(g,m.black,px,.012,pz,.10,.024,.145).name='stray paw pad';
  sphere(g,m.ash,px,.047,pz,.068,.045,.098).name='stray paw upper';
 }return g}
export function throne(p,m,x,y,z,r){const g=group(p,x,y,z);for(let i=0;i<3;i++)box(g,m.stone,0,.15+i*.23,0,3.4-i*.5,.3,3-i*.5);box(g,m.black,0,1.75,-.55,1.6,2.3,.45);box(g,m.iron,0,.92,.16,1.72,.21,1.28);for(let k of [-1,1]){beam(g,m.iron,V(k*.9,.8,.4),V(k*.9,1.4,.4),.16);box(g,m.wood,k*.9,1.42,-.06,.3,.2,1.45);chain(g,m.iron,V(k*.83,1.05,.15),V(k*2.3,.1,1.5),9)}
 for(let i=0;i<15;i++){let a=(i-7)*.14;beam(g,m.bone,V(Math.sin(a)*.7,1.7,-.7),V(Math.sin(a)*1.75,2.5+Math.cos(a)*1.4,-.75),.055)}crownSkull(g,m,0,3.05,-.38,.6);return g}
export function puddles(p,m,r,w,l){const mat=new T.MeshStandardMaterial({color:0x59706a,metalness:.68,roughness:.16,transparent:true,opacity:.25});for(let i=0;i<28;i++){let q=add(p,new T.CircleGeometry(1,16),mat,(r()-.5)*w,.014,(r()-.72)*l, .9+r()*2.3, .35+r()*1.2,1);q.rotation.x=-Math.PI/2}}
export function shacks(p,m,side,z,r){const x=side*6.9,g=group(p,x,0,z);box(g,m.corrugated,0,1.65,0,4.7,3.3,7);box(g,m.black,-side*2.36,1.3,.1,.04,2.6,1.7);box(g,m.corrugated,0,3.4,0,5.2,.22,7.8).rotation.z=.12*side;for(let i=0;i<14;i++){const sl=box(g,m.corrugated,-side*2.4,1.65,-3.3+i*.50,.09,3.28,.32);sl.rotation.z=(r()-.5)*.05}return g}
export function altar(p,m,x,y,z){const g=group(p,x,y,z);box(g,m.stone,0,.23,0,3.2,.45,1.9);box(g,m.stone,0,.88,0,2.6,1.0,1.3);box(g,m.stone,0,1.45,0,3.1,.25,1.6);for(let k of [-1,1])chain(g,m.iron,V(k*1.3,1.55,.8),V(k*1.75,.1,1.4),7);return g}
export function centerpiece(p,m,kind,x,z,r,flames){
 switch(kind){
 case 'chalice':{const a=altar(p,m,x,0,z);chalice(a,m,0,1.59,0,1.0);return a}
 case 'throne':return throne(p,m,x,0,z,r);
 case 'skull':{let g=arch(p,m,x,z,4,6);crownSkull(g,m,0,5.2,.5,1.0);return g}
 case 'gate':{let g=arch(p,m,x,z,4.2,6.1);for(let i=-3;i<=3;i++)beam(g,m.iron,V(i*.55,.2,0),V(i*.55,4.45,0),.055);chain(g,m.iron,V(-2,3.7,.25),V(2,1.9,.25),14);return g}
 case 'sedan':return sedan(p,m,x,0,z,true);
 case 'sign':return sign(p,m,'THE HOLLER|DEAD END',x,1.95,z,2.6,1.05);
 case 'streetlamp':{let g=group(p,x,0,z);beam(g,m.iron,V(),V(0,7,0),.07);beam(g,m.iron,V(0,6.8,0),V(1.8,6.8,0),.055);box(g,m.white,1.8,6.73,0,.8,.09,.42);return g}
 case 'dog':return dog(p,m,x,0,z);
 case 'sneaker':{let g=group(p,x,.04,z);box(g,m.red,0,.12,0,.25,.20,.59);box(g,m.ash,0,.02,0,.27,.05,.62);return g}
 case 'cage':{let g=group(p,x,0,z);for(let a=0;a<16;a++){let t=a*6.283/16;beam(g,m.iron,V(Math.cos(t),.1,Math.sin(t)),V(Math.cos(t),2.8,Math.sin(t)),.05)}for(let i=0;i<3;i++){let q=add(g,new T.TorusGeometry(1,.068,6,20),m.iron,0,.1+i*1.35,0);q.rotation.x=Math.PI/2}chain(g,m.iron,V(0,2.9,0),V(0,5.5,0),11);return g}
 case 'chain':{let g=group(p,x,0,z);for(let k of [-1,1]){box(g,m.stone,k*1.6,1.7,0,.6,3.4,.6);chain(g,m.iron,V(k*1.6,3.5,0),V(0,.27,0),13)}return g}
 case 'lantern':return lantern(p,m,x,.2,z);
 case 'drum':return brazier(p,m,x,0,z,flames,1.7);
 case 'rail':{let g=group(p,x,0,z);for(let k of [-1,1])box(g,m.iron,k*.68,.09,-1.5,.09,.17,8);for(let i=0;i<10;i++)box(g,m.wood,0,.03,-5+i*.8,2.1,.14,.25);return g}
 case 'bridge':{let g=group(p,x,0,z);for(let i=0;i<14;i++)box(g,m.wood,0,.05,-4+i*.6,2.9,.13,.55);for(let k of [-1,1]){for(let i=0;i<4;i++)beam(g,m.iron,V(k*1.4,0,-4+i*2.4),V(k*1.4,1.25,-4+i*2.4),.06);chain(g,m.iron,V(k*1.4,1.1,-4),V(k*1.4,1.1,3.2),18)}return g}
 case 'table':{let g=group(p,x,0,z);box(g,m.wood,0,1.03,0,2.3,.15,5.0);for(let a of [-1,1])for(let b of [-1,1])box(g,m.wood,a*.94,.5,b*2.1,.14,1,.14);for(let j=0;j<4;j++){chalice(g,m,-.7,1.12,-1.8+j*1.1,.35);cy(g,m.iron,.5,1.14,-1.8+j*1.1,.3,.05)}return g}
 case 'coins':{let g=altar(p,m,x,0,z);for(let i=0;i<40;i++)cy(g,m.bronze,(r()-.5)*2.5,1.6+r()*.1,(r()-.5)*1.3,.09,.035);return g}
 case 'wallet':{let g=altar(p,m,x,0,z);box(g,m.wood,0,1.65,0,.5,.07,.29);for(let i=0;i<5;i++)box(g,m.ash,.22+i*.04,1.69+i*.008,0,.28,.014,.14);return g}
 case 'phone':{let g=group(p,x,0,z);box(g,m.iron,0,.85,0,.17,1.7,.17);box(g,m.black,0,1.7,0,.43,.62,.2);box(g,m.cyan,0,1.83,.11,.26,.23,.015);return g}
 case 'crate':{let g=group(p,x,0,z);for(let i=0;i<4;i++)box(g,m.wood,(i%2)*.9-.45,.45+Math.floor(i/2)*.9,0,.83,.85,.82);return g}
 case 'mirror':{let g=group(p,x,0,z);box(g,m.iron,0,1.6,0,2.2,3.2,.19);box(g,m.glass,0,1.65,.11,1.87,2.87,.045);return g}
 case 'door':{let g=group(p,x,0,z);box(g,m.wood,0,1.4,0,1.5,2.8,.3);sphere(g,m.bronze,.55,1.35,.19,.07,.07,.07);return g}
 case 'tablet':{let g=group(p,x,0,z);box(g,m.stone,0,1.35,0,1.1,2.7,.3);sign(g,m,'REMEMBER|YOUR NAME',0,1.8,.17,.9,.8);return g}
 default:return altar(p,m,x,0,z)}
}
export const sharedGeometries=new Set([BOX,BALL,ROCK,CONE,CYL]);
