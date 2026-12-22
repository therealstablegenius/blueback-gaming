// Original optical reel window for the four server-authoritative cabinet modes.
// Presentation only: the caller owns all symbols, outcomes, paylines and timing.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const W=5.22,H=1.92,OPEN_W=4.82,OPEN_H=1.54;
const palette={midnight:[0x88704c,0x271c20],gold:[0xb28a4b,0x392a18],emerald:[0x8ea99a,0x16352c],neon:[0x9c8faa,0x241a3d]};
const gold='#725019',ink='#71101d',dark='#292325';
// Flat printed ink albedo. No baked spotlight: curvature and lighting come
// from the real surface normals and the engine's existing PBR light probe.
function inkMap(id,detail){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=detail?512:256;
 const c=canvas.getContext('2d'),size=canvas.width; c.scale(size/512,size/512);
 c.fillStyle='#e5e0cf';c.fillRect(0,0,512,512);
 // Deterministic paper grain, independent from game RNG. Tiny neutral variation.
 for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=4){const n=((Math.imul(x+19,97)^Math.imul(y+71,191))>>>3)%13;c.fillStyle=n<6?'#493c2810':'#ffffff16';c.fillRect(x,y,1.8,1.8)}
 c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
 function letter(s,y,font,color,max=430){c.font=font;c.fillStyle=color;c.fillText(s,256,y,max)}
 if(id==='SEVEN'||id==='TENX7'){
  const cy=id==='TENX7'?224:256;c.font='italic 900 355px Georgia';
  c.strokeStyle='#542b25';c.lineWidth=17;c.strokeText('7',250,cy,415);
  c.strokeStyle='#b18a42';c.lineWidth=7;c.strokeText('7',250,cy,415);
  c.fillStyle=ink;c.fillText('7',250,cy,415);
  if(id==='TENX7')letter('10×',420,'bold 78px system-ui',dark);
 }else if(id==='BAR'||id==='WILD'){
  c.fillStyle=id==='BAR'?'#242022':'#80501f';c.beginPath();c.roundRect(45,169,422,174,20);c.fill();c.strokeStyle='#bd9a55';c.lineWidth=8;c.stroke();
  letter(id,256,'900 128px system-ui','#fff4d7',372);
 }else if(id==='DIAMOND'){
  c.beginPath();c.moveTo(256,66);c.lineTo(439,256);c.lineTo(256,446);c.lineTo(73,256);c.closePath();c.fillStyle='#146486';c.fill();c.strokeStyle='#264b66';c.lineWidth=8;c.stroke();
  for(const [points,color] of [[[[256,66],[439,256],[256,209]],'#66afbe'],[[[256,209],[439,256],[256,446]],'#0d4566'],[[[73,256],[256,209],[256,446]],'#3189a4'],[[[73,256],[256,66],[256,209]],'#a4d3ce']]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill()}
 }else if(id==='BELL'){
  c.fillStyle='#976719';c.strokeStyle=gold;c.lineWidth=10;c.beginPath();c.moveTo(105,345);c.bezierCurveTo(178,279,123,142,256,118);c.bezierCurveTo(389,142,334,279,407,345);c.lineTo(105,345);c.fill();c.stroke();
  c.fillStyle='#c7a04b';c.beginPath();c.moveTo(172,303);c.bezierCurveTo(199,234,170,167,230,143);c.bezierCurveTo(204,211,226,266,199,303);c.closePath();c.fill();
  c.fillStyle='#966627';for(const [y,r] of [[103,20],[379,31]]){c.beginPath();c.arc(256,y,r,0,Math.PI*2);c.fill();c.stroke()}
 }else if(id==='CHERRY'){
  c.strokeStyle='#3b6039';c.lineWidth=14;for(const x of [169,341]){c.beginPath();c.moveTo(x,303);c.quadraticCurveTo(x+12,175,268,83);c.stroke()}
  c.fillStyle='#46794b';c.beginPath();c.moveTo(268,91);c.quadraticCurveTo(333,54,377,117);c.quadraticCurveTo(314,160,268,91);c.fill();
  for(const x of [169,341]){c.fillStyle='#80172a';c.beginPath();c.arc(x,327,83,0,Math.PI*2);c.fill();c.strokeStyle='#671b2a';c.lineWidth=7;c.stroke();c.fillStyle='#da6970';c.beginPath();c.ellipse(x-25,298,17,28,.6,0,Math.PI*2);c.fill()}
 }else letter(String(id),256,'bold 100px Georgia',dark);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
export function matchedCells(n,m,spinning,winning,paylines){
 const cells=new Set();
 if(!spinning)for(const win of winning||[]){
  const line=paylines?.[win.lineIndex];if(!line||!Number.isInteger(win.count)||win.count<3)continue;
  for(let i=0;i<Math.min(n,win.count);i++){const row=line[i];if(Number.isInteger(row)&&row>=0&&row<m)cells.add(i*m+row)}
 }
 return cells;
}
export function createCabinetReels(group,{detail}){

 const brass=new T.MeshStandardMaterial({color:palette.midnight[0],roughness:.31,metalness:.88});
 const enamel=new T.MeshStandardMaterial({color:palette.midnight[1],roughness:.46,metalness:.28});
 const rubber=new T.MeshStandardMaterial({color:0x141315,roughness:.91});
 const steel=new T.MeshStandardMaterial({color:0x89847a,roughness:.42,metalness:.86});
 const neutral=new T.MeshBasicMaterial({color:0xc29e62,toneMapped:false});
 const matched=new T.MeshBasicMaterial({color:0x287b5c,toneMapped:false});
 const maps=new Map(),ribbons=[],markers=[];let n=0,m=0,theme='';
 const object=(geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o};
 const box=(w,h,d,mat,x,y,z,r=.025)=>object(new RoundedBoxGeometry(w,h,d,detail?2:1,Math.min(r,d/2,w/2,h/2)),mat,x,y,z);
 function rebuild(cols,rows){
  group.traverse(o=>o.geometry?.dispose());group.clear();ribbons.length=markers.length=0;n=cols;m=rows;
  const w=OPEN_W/n,h=OPEN_H/m;
  // Recessed powder-coated housing, overlaid inner gasket, brushed brass rails.
  box(W,H,.24,enamel,0,0,-.33,.075);
  box(W-.16,H-.14,.15,rubber,0,0,-.19,.05);
  for(const side of [-1,1]){
   box(W-.08,.115,.23,brass,0,side*(H/2-.08),.02,.035);
   box(W-.27,.043,.1,steel,0,side*(OPEN_H/2+.042),.075,.016);
   box(.145,H-.17,.22,brass,side*(W/2-.085),0,.02,.035);
   box(.042,H-.26,.09,rubber,side*(OPEN_W/2+.035),0,.09,.015);
  }
  // Use actual camera-facing curvature across the entire opening, not a
  // separate convex card for each row. Vertices share the same cylinder.
  for(let col=0;col<n;col++){
   const x=(col-(n-1)/2)*w;
   for(let row=0;row<m;row++){
    const y=((m-1)/2-row)*h;
    const geo=new T.PlaneGeometry(w-.064,h,1,detail?16:8),p=geo.attributes.position;
    const normals=geo.attributes.normal,R=1.55;
    for(let j=0;j<p.count;j++){const yy=y+p.getY(j),zz=Math.sqrt(R*R-yy*yy);p.setZ(j,.16-R+zz);normals.setXYZ(j,0,yy/R,zz/R)}
    const o=object(geo,rubber,x,y,0);ribbons.push(o);
    // Small underline for a confirmed matched cell, never an idle-win cue.
    const marker=object(new T.PlaneGeometry(w*.73,.020),matched,x,y-h*.44,.205);marker.visible=false;markers.push(marker);
   }
   if(col<n-1)box(.063,OPEN_H+.025,.185,steel,x+w/2,0,.075,.025);
  }
  // Quiet center-line markers outside the symbol print area.
  for(const side of [-1,1]){
   const shape=new T.Shape();shape.moveTo(-.047,-.036);shape.lineTo(.047,0);shape.lineTo(-.047,.036);shape.closePath();
   const p=object(new T.ShapeGeometry(shape),neutral,side*(OPEN_W/2+.068),0,.17);if(side===1)p.rotation.z=Math.PI;
  }
  // Combine stationary housing and rails by shared material. Preserve
  // individually addressable symbol/confirmed-cell meshes.
  const batches=new Map(),dynamic=new Set([...ribbons,...markers]);
  for(const o of [...group.children]){
   if(dynamic.has(o))continue;
   o.updateMatrix();const g=o.geometry;g.applyMatrix4(o.matrix);
   if(!batches.has(o.material))batches.set(o.material,[]);
   batches.get(o.material).push(g);group.remove(o);
  }
  for(const [mat,geos] of batches){const merged=mergeGeometries(geos);object(merged,mat,0,0,0);geos.forEach(g=>g.dispose())}
 }
 function material(id){
  if(!maps.has(id)){const map=inkMap(id,detail);maps.set(id,detail?new T.MeshStandardMaterial({map,metalness:0,roughness:.82,envMapIntensity:.35}):new T.MeshLambertMaterial({map}));}
  return maps.get(id);
 }
 function update({grid,spinning,winning,paylines}){
  if(!grid?.length||!grid[0]?.length)return;
  if(n!==grid.length||m!==grid[0].length)rebuild(grid.length,grid[0].length);
  const nextTheme=document.body.dataset.theme||'midnight';if(nextTheme!==theme){theme=nextTheme;const [a,b]=palette[theme]||palette.midnight;brass.color.setHex(a);enamel.color.setHex(b)}
  grid.forEach((col,i)=>col.forEach((v,j)=>{const o=ribbons[i*m+j];if(o)o.material=material(v)}));
  markers.forEach(o=>o.visible=false);
  // Only draw cells the backend actually reported as matched; never infer
  // anything from symbols or preview. Keep all outcome/receipt logic outside.
  for(const index of matchedCells(n,m,spinning,winning,paylines))markers[index].visible=true;
 }
 return {update,width:W+.05,height:H+.04};
}
