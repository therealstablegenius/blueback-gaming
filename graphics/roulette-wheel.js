// Original Blueback wheel model. Presentation only: the caller owns the
// authoritative number, sector sequence, animation and result text.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const TAU=Math.PI*2;

// Radial cross-section in (radius, height); the wheel lies in the XY plane.
// Projected UVs keep the number atlas aligned to the physical dividers.
function surface(profile,segments){
 const p=[],uv=[],indices=[];
 for(const [r,z] of profile)for(let i=0;i<=segments;i++){
  const a=i/segments*TAU,x=r*Math.cos(a),y=r*Math.sin(a);
  p.push(x,y,z);uv.push(.5+x*.5,.5+y*.5);
 }
 const stride=segments+1;
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<segments;i++){
  const a=j*stride+i,b=a+stride;indices.push(a,b,a+1,a+1,b,b+1);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function sectors(c,wheel){
 const d=TAU/wheel.length;
 c.translate(256,256);
 for(let i=0;i<wheel.length;i++){
  // Exact equal-angle sectors, rather than overlapping rectangular stripes.
  c.save();c.rotate(i*d);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,256,-Math.PI/2-d/2,-Math.PI/2+d/2);c.closePath();
  c.fillStyle=i===0?'#0b4b2a':i%2?'#861728':'#0c1015';c.fill();
  c.fillStyle='#f8ecd8';c.font='bold 21px sans-serif';
  c.fillText(String(wheel[i]),0,-202);c.restore();
 }
}

function wood(c){
 // Original, deterministic end-grain/turned-rim approximation: no downloaded
 // imagery or baked specular highlight. Lighting supplies the reflections.
 c.fillStyle='#49291f';c.fillRect(0,0,512,512);
 let state=0x420793;
 const random=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<210;i++){
  const r=20+i*1.15,a=random()*TAU;
  c.strokeStyle=i%3===0?'#be804723':'#1c100c30';c.lineWidth=.45+random()*1.3;
  c.beginPath();
  for(let j=0;j<=100;j++){
   const th=j/100*TAU+a,rr=r+Math.sin(th*3+a)*1.2+Math.sin(th*9+a)*.6;
   const x=256+rr*Math.cos(th),y=256+rr*Math.sin(th);
   if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.stroke();
 }
}

export function buildRouletteWheel({mesh,group,pbrArt,art,metal,ivory,wheel,number,compact=false}){
 const rotor=new T.Group();group.add(rotor);
 const brass=metal;
 const timber=(compact?art:pbrArt)(compact?'roulette-turned-wood-low-v1':'roulette-turned-wood-v1',wood,.57);
 // At small/software resolutions keep the sector paint readable without a
 // costly second specular BRDF. The brass and result marker retain PBR; the full tier also shades wood and lacquer.
 const lacquer=(compact?art:pbrArt)(compact?'roulette-lacquer-low-v1':'roulette-lacquer-v1',c=>sectors(c,wheel),.5);
 const ringSegments=compact?48:96;
 const circle=(profile,material,parent=group,segments=ringSegments)=>mesh(surface(profile,segments),material,0,0,0,parent);
 const parts=(profiles,segments=ringSegments)=>profiles.map(profile=>surface(profile,segments));
 const combine=(geometries,material,parent)=>{const geo=mergeGeometries(geometries);for(const part of geometries)part.dispose();return mesh(geo,material,0,0,0,parent)};
 // Stationary wooden bowl, rounded lip and sloping ball track. Cross-sections
 // expose real profile depth and highlights without changing the camera.
 circle([[.87,.005],[.89,.055],[.92,.095],[.956,.10],[.98,.08],[.993,.035],[.993,-.10]],timber);
 combine(parts([[[.855,.032],[.88,.045],[.91,.075],[.925,.092],[.932,.09]],
  [[.925,.092],[.932,.101],[.946,.103],[.957,.095]]]),brass,group);
 // All painted pockets and the number band belong to the rotating assembly.
 // Pocket crowns take a bevel-like profile; dividers are real shallow ribs.
 circle([[.52,.018],[.535,.008],[.69,.008],[.729,.038],[.735,.065],[.85,.065],[.865,.035]],lacquer,rotor,compact?74:148);
 const ribs=parts([[[.514,.027],[.522,.043],[.533,.043],[.543,.019]],
  [[.716,.027],[.728,.059],[.739,.071],[.747,.066]]]);
 for(let i=0;i<wheel.length;i++){
  const a=Math.PI/2-(i+.5)*TAU/wheel.length;
  const geo=new T.BoxGeometry(.184,.011,.038);
  geo.translate(.625,0,.032);geo.rotateZ(a);ribs.push(geo);
 }

 // Turned central wood cone and three-piece solid spindle, not a floating orb.
 circle([[.018,.14],[.08,.135],[.17,.098],[.31,.057],[.47,.032],[.515,.023]],timber,rotor);
 ribs.push(surface([[.001,.225],[.038,.225],[.06,.216],[.075,.19],[.07,.163],[.047,.151],[.047,.119],[.10,.111],[.117,.099],[.117,.081]],compact?32:64));
 // Batch all rotor brass to one actual mesh submission. No per-pocket draw call.
 combine(ribs,brass,rotor);
 // The marker corresponds to the already-projected result, not ball physics.
 // Keep its position at the top of the settled pocket as in the legacy view.
 if(number!=null)mesh(new T.SphereGeometry(.047,compact?12:20,compact?8:12),ivory,0,.625,.066);
 return rotor;
}
