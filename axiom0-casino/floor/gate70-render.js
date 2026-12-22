// Original road and scenery art; physical dimensions are display-only.
// No map, core gameplay, RNG, collision, or navigation changes. Canvas textures
// use a private deterministic generator, independent of the game's random source.
import * as THREE from './three.module.js';
import { buildCoachwork, COACH } from './prospect-render.js';
export const seeded = seed => () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export const ROAD_HALF=7.4, ROAD_TILE=12, GROUND_TILE=24;
export function roadMarkPixels(w,h){
  const center=x=>Math.round((x+ROAD_HALF)/(2*ROAD_HALF)*w);
  // Three internal boundaries remain halfway between the original four lanes.
  const dashW=Math.max(2,Math.round(.12/(2*ROAD_HALF)*w));
  return {solid:[center(-7.18),center(7.18)],dash:[center(-3.5),center(0),center(3.5)],width:dashW,segment:h/4};
}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function texture(c,aniso=4){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t;}
export function roadTextures(low=false){
  const w=low?512:1024,h=w,c=makeCanvas(w,h),g=c.getContext('2d'),R=seeded(274911),image=g.createImageData(w,h),a=image.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,lanepos=(u*4)%1,wear=Math.exp(-Math.pow((lanepos-.24)*8,2))+Math.exp(-Math.pow((lanepos-.76)*8,2));
    const aggregate=R(), variation=4*Math.sin(x*.039+y*.011)*Math.sin(y*.027-x*.031);
    const n=44+variation+aggregate*18-wear*4+(aggregate>.96?12:0);
    const i=(y*w+x)*4;a[i]=n;a[i+1]=n+1;a[i+2]=n+2;a[i+3]=255;
  }
  g.putImageData(image,0,0);
  // Faint sealed repairs and edge gravel, baked into the albedo.
  for(let j=0;j<14;j++){
    const x=R()*w,y=R()*h;g.strokeStyle='rgba(20,19,19,.22)';g.lineWidth=Math.max(1,w/512);g.beginPath();g.moveTo(x,y);
    let px=x,py=y;for(let k=0;k<6;k++){px+=(R()-.5)*w*.08;py+=(R()-.5)*h*.09;g.lineTo(px,py);}g.stroke();
  }
  const marks=roadMarkPixels(w,h),m=makeCanvas(w,h),mg=m.getContext('2d');
  mg.fillStyle='#000';mg.fillRect(0,0,w,h);
  function mark(x,y,len){
    const dx=x-marks.width/2;g.fillStyle='#c9c6b5';g.fillRect(dx,y,marks.width,len);
    mg.fillStyle='#c9c6b5';mg.fillRect(dx,y,marks.width,len);
    // Original weathered paint stipple, not holes in the surface.
    for(let j=0;j<len/4;j++){let px=dx+R()*marks.width,py=y+R()*len;g.fillStyle='rgba(55,55,49,.28)';g.fillRect(px,py,1,Math.max(1,w/512));}
  }
  for(const x of marks.solid)mark(x,0,h);
  // 3 m painted dash, 3 m gap, repeating along the 12 m UV tile.
  for(const x of marks.dash)for(let y=0;y<h;y+=h/2)mark(x,y,h/4);
  return {albedo:texture(c,2),paint:texture(m,1)};
}
export function groundTexture(low=false){
  const n=low?256:512,c=makeCanvas(n,n),g=c.getContext('2d'),R=seeded(3117),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=(y*n+x)*4,noise=R(),line=Math.sin(x/n*Math.PI*8)*Math.sin(y/n*Math.PI*6)+.5*Math.sin((x+y)/n*Math.PI*18),v=113+line*17+noise*31;
    im.data[k]=v;im.data[k+1]=v+5;im.data[k+2]=v-12;im.data[k+3]=255;
  }g.putImageData(im,0,0);
  const t=texture(c,1);return t;
}
// Low-poly tiers, but irregular silhouettes and smooth normal fields instead
// of seven-sided cones. Reuse the geometry across every fixed-size scenery pool.
export function ridgeGeometry(segments=18,rings=6){
  const p=[],ix=[];
  for(let j=0;j<=rings;j++){
    const t=j/rings,r=Math.cos(t*Math.PI/2)*.999+.001;
    for(let k=0;k<=segments;k++){
      const a=k/segments*Math.PI*2,w=1+.11*Math.sin(3*a+.9)+.065*Math.sin(5*a-1.1);
      const yy=-.5+Math.pow(t,.86)+.045*Math.sin(a*3+1)*Math.sin(t*Math.PI);
      p.push(Math.cos(a)*r*w,yy,Math.sin(a)*r*(1+.08*Math.sin(4*a)));
    }
  }
  for(let j=0;j<rings;j++)for(let k=0;k<segments;k++){const a=j*(segments+1)+k,b=a+segments+1;ix.push(a,b,a+1,b,b+1,a+1);}
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geom.setIndex(ix);geom.computeVertexNormals();geom.computeBoundingSphere();return geom;
}
export function pineGeometry(low=false){
  const sides=low?7:11,vertices=[],colors=[],idx=[];
  const rings=[[2.3,1.32],[2.62,2.12],[3.18,1.62],[4.05,1.02],[4.22,1.67],[4.85,1.25],
    [5.58,.81],[5.67,1.29],[6.24,.96],[6.85,.55],[6.96,.89],[7.51,.56],[8.12,.27],[8.65,.018]];
  for(let j=0;j<rings.length;j++)for(let k=0;k<=sides;k++){
    const a=k/sides*Math.PI*2,[h,r]=rings[j],jitter=1+.13*Math.sin(a*3+j*.38)+.07*Math.cos(a*5-j*.29);
    vertices.push(Math.cos(a)*r*jitter,h+.13*Math.sin(a*4+j*.55),Math.sin(a)*r*jitter);
    const t=j/(rings.length-1),c=.59+.22*t+.07*Math.cos(a*3+j*.4);colors.push(c*.87,c,c*.84);
  }
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<sides;k++){const a=j*(sides+1)+k,b=a+sides+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function contactTexture(low=false){
  const c=makeCanvas(low?64:128,low?64:128),g=c.getContext('2d'),n=c.width,im=g.createRadialGradient(n*.5,n*.5,n*.10,n*.5,n*.5,n*.49);im.addColorStop(0,'rgba(0,0,0,.7)');im.addColorStop(.45,'rgba(0,0,0,.5)');im.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=im;g.fillRect(0,0,n,n);return texture(c,1);
}
export function createSky(){
  const c=makeCanvas(512,256),g=c.getContext('2d'),map=texture(c,1);
  map.wrapT=THREE.ClampToEdgeWrapping;
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1050,24,12),new THREE.MeshBasicMaterial({map,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));
  mesh.frustumCulled=false;mesh.renderOrder=1000;
  const css=(n)=>'#'+n.toString(16).padStart(6,'0');
  function paint(sky,fog){
    const grad=g.createLinearGradient(0,0,0,c.height);grad.addColorStop(0,css(sky));grad.addColorStop(.28,css(sky));grad.addColorStop(.50,css(fog));grad.addColorStop(.72,css(sky));grad.addColorStop(1,css(sky));g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
    const R=seeded(5177);
    for(let i=0;i<75;i++){const x=R()*c.width,y=R()*c.height*.30,alpha=.05+R()*.23;g.fillStyle='rgba(224,236,255,'+alpha+')';g.fillRect(x,y,R()<.1?1.2:.65,.8);}
    // Subtle layered horizon clouds; not a physical atmosphere solver.
    for(let i=0;i<21;i++){const x=R()*c.width,y=45+R()*55,r=18+R()*32,cl=g.createRadialGradient(x,y,0,x,y,r);cl.addColorStop(0,'rgba(8,11,18,.12)');cl.addColorStop(1,'rgba(8,11,18,0)');g.save();g.translate(x,y);g.scale(1,.32);g.translate(-x,-y);g.fillStyle=cl;g.fillRect(x-r,y-r,2*r,2*r);g.restore();}
    map.needsUpdate=true;
  }return {mesh,paint};
}
export function waterTexture(low=false){
  const c=makeCanvas(low?128:256,low?128:256),g=c.getContext('2d'),R=seeded(55931),n=c.width;
  g.fillStyle='#77818b';g.fillRect(0,0,n,n);
  for(let i=0;i<160;i++){const x=R()*n,y=R()*n,len=5+R()*n*.22;g.strokeStyle=R()>.5?'rgba(206,220,229,.13)':'rgba(18,26,35,.13)';g.lineWidth=.7+R()*1.5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.52,y+(R()-.5)*5,x+len,y+.8);g.stroke();}
  const map=texture(c,2);map.repeat.set(24,3);return map;
}
// Use a tiny original authored directional radiance rig, not a photographic
// HDRI or scene reflection. Scope it to cars and water instead of the whole road.
export function carProbe(renderer){
  const probe=new THREE.Scene(),sphere=new THREE.Mesh(new THREE.SphereGeometry(100,16,8),new THREE.MeshBasicMaterial({color:0x687387,side:THREE.BackSide}));probe.add(sphere);
  const moon=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(1.8,2.1,2.5),toneMapped:false,side:THREE.DoubleSide});
  const strip=new THREE.Mesh(new THREE.PlaneGeometry(28,75),moon);strip.position.set(-45,60,0);strip.rotation.x=Math.PI/2;probe.add(strip);
  const horizon=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(.75,.49,.35),toneMapped:false,side:THREE.DoubleSide});
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(85,13),horizon);panel.position.set(57,8,0);panel.rotation.y=Math.PI/2;probe.add(panel);
  const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromScene(probe,.06);pm.dispose();probe.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  return rt.texture;
}
function yAt(rows,z){let i=1;while(i<rows.length-1&&rows[i][0]<z)i++;const a=rows[i-1],b=rows[i],t=(z-a[0])/(b[0]-a[0]);return a[3]+(b[3]-a[3])*t+.028;}
export function roadCoach(color,len,low,env,{stripe=false,kind='coupe',trim=0x7d838a}={}){
  const g=buildCoachwork({kind,color,trim},{low}),p=COACH[kind];
  if(stripe){
    // Two narrow stripes follow the actual hood, deck and roof surfaces;
    // no flat plank spanning across the passenger compartment.
    const paint=new THREE.MeshStandardMaterial({color:0xe5dccb,metalness:.11,roughness:.42});
    const addBand=(z0,z1,yfn)=>{const pos=[],idx=[];for(let i=0;i<=12;i++){const z=z0+(z1-z0)*i/12;pos.push(-.18,yfn(z),z,.18,yfn(z),z);if(i<12){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setIndex(idx);q.computeVertexNormals();g.add(new THREE.Mesh(q,paint));};
    addBand(-2.45,-1.94,z=>yAt(p.sections,z));addBand(.92,2.45,z=>yAt(p.sections,z));addBand(-.98,.17,z=>1.357+(z+.98)*.017);
  }
  // Original forward convention in the drive is -Z, coachwork is +Z.
  const baseLen=p.sections.at(-1)[0]-p.sections[0][0];g.scale.z=len/baseLen;g.rotation.y=Math.PI;
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.material.envMap=env;if(o.material.emissive?.getHex()===0x8e1720)o.material.emissiveIntensity=1.3;}});
  return g;
}
