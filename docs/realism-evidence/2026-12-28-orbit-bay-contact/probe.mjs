// Diagnostic only, not a release test. Does not change runtime or connect to services.
// From repository root: node docs/realism-evidence/2026-12-28-orbit-bay-contact/probe.mjs
import { readFileSync } from 'node:fs';
import { OrbitBay, ORBIT } from '../../../axiom0-casino/floor/orbit-core.js';

function probe(OrbitBay, ORBIT, renderSource) {
  const must = (ok, label) => { if (!ok) throw new Error(label); };
  // Read dimensions from pinned renderer; refuse unsupported source-shape changes.
  const deck = renderSource.match(/new THREE\.BoxGeometry\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\),\s*hullMat\)/);
  const dp = renderSource.match(/deck\.position\.set\((-?[\d.]+),\s*(-?[\d.]+),\s*(-?[\d.]+)\)/);
  const bar = renderSource.match(/new THREE\.CylinderGeometry\(0\.12,\s*0\.12,\s*([\d.]+),\s*12\)/);
  const bp = renderSource.match(/centrifugePivot\.position\.set\(0,\s*([\d.]+),\s*(-?[\d.]+)\)/);
  must(deck && dp && bar && bp, 'Renderer geometry shape changed: inspect and update analytical reference.');
  must(renderSource.includes('centrifugePivot.rotation.z += deltaTime * 1.1'), 'Renderer rotation changed.');
  const [width,height,length] = deck.slice(1).map(Number), [dx,dy,dz] = dp.slice(1).map(Number);
  const top = dy + height/2, zMin = dz-length/2, zMax = dz+length/2;
  const halfBar = +bar[1]/2, cy=+bp[1], cz=+bp[2];
  const guards = {};
  const a = new OrbitBay(); a.jump(); let home=0;
  for (let i=0;i<100;i++) { a.update(0.02); home=Math.max(home,a.p.y); }
  const b = new OrbitBay(); b.toggleMagBoots(); b.jump(); let moon=0;
  for (let i=0;i<300;i++) { b.update(0.02); moon=Math.max(moon,b.p.y); }
  guards.higherLowGravityJump=moon>home;
  const v = new OrbitBay(); v.toggleMagBoots(); v.p={x:-3.4,y:1.2,z:-8}; v.v={x:0,y:0,z:0}; v.vents[0].c=0.1;
  for(let i=0;i<30;i++){v.p.y=1.2;v.update(0.02);}
  guards.ventShove=v.v.x>0;
  const rescue = new OrbitBay(); rescue.p={x:6,y:0.5,z:0};
  guards.grapple=rescue.grapple()===true && rescue.v.x<0;
  must(Object.values(guards).every(Boolean), 'Existing rule guard failed');
  const support=[];
  for(const x of [0,3.9,4.1,-3.9,-4.1]) for(const z of [zMin-.1,zMin,zMin+.1,-20,0,zMax-.1,zMax,zMax+.1,zMax+16]) {
    const m=new OrbitBay(); m.p={x,y:top+.01,z};m.v={x:0,y:-1,z:0};m.update(.02);
    const expected=Math.abs(x-dx)<=width/2 && z>=zMin && z<=zMax;
    const actual=Math.abs(m.p.y-top)<1e-9 && m.v.y===0;
    support.push({x,z,expected,actual});
  }
  const drag=[];
  for(const boots of [true,false]) for(const hz of [30,60,120]) {
    const m=new OrbitBay(); if(!boots)m.toggleMagBoots(); m.v.z=1;
    for(let i=0;i<hz;i++)m.update(1/hz);
    drag.push({boots,hz,finalSpeed:m.v.z,distance:m.p.z});
  }
  // A Three.js cylinder aligned +Y rotates around +Z: unit axis (-sin,cos).
  // For these measured centerline points, test coincidence with existing gameplay hit logic.
  const hits=[];
  for(const degrees of [0,30,45,60,90,120,135,150]) {
    const theta=degrees*Math.PI/180;
    for(const t of [-3,-1.5,0,1.5,3]){
      const p={x:-Math.sin(theta)*t,y:cy+Math.cos(theta)*t,z:cz};
      if(p.y<0 || Math.abs(p.x-dx)>width/2)continue;
      const m=new OrbitBay();m.ring=theta;
      hits.push({degrees,t,actual:m.barHits(p)});
    }
  }
  const theta=Math.PI/4, m=new OrbitBay();m.ring=theta;
  const mirrored={x:Math.sin(theta)*halfBar,y:cy+Math.cos(theta)*halfBar,z:cz};
  const dot=mirrored.x*(-Math.sin(theta))+(mirrored.y-cy)*Math.cos(theta);
  const t=Math.max(-halfBar,Math.min(halfBar,dot));
  const separation=Math.hypot(mirrored.x-(-Math.sin(theta)*t),mirrored.y-cy-Math.cos(theta)*t);
  return {geometry:{width,height,length,top,zMin,zMax,halfBar,cy,cz},guards,jumpHeights:{home,moon},support:{sampleCount:support.length,mismatches:support.filter(p=>p.actual!==p.expected)},drag,barCenterline:{sampleCount:hits.length,hits:hits.filter(s=>s.actual).length,misses:hits.filter(s=>!s.actual).length},mirroredProbe:{hit:m.barHits(mirrored),separation},gravity:ORBIT};
}

const rendererSource = readFileSync(new URL('../../../axiom0-casino/floor/orbit-bay.js', import.meta.url), 'utf8');
console.log(JSON.stringify(probe(OrbitBay, ORBIT, rendererSource), null, 2));
