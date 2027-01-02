import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction} from './transfer.mjs';
import {ellipseFoci,ellipseFociDiagram} from './ellipse-foci.mjs';
import {diagram} from './diagram.mjs';
import {velocityComponents} from './velocity-components.mjs';
import {coastEnergyDiagram} from './coast-energy.mjs';
import {coastMomentumDiagram} from './coast-momentum.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b} (±${tol})`);
const point=(s,id)=>{const m=s.match(new RegExp('id="'+id+'" cx="([.0-9-]+)" cy="([.0-9-]+)"'));assert.ok(m,id);return m.slice(1).map(Number)};
const line=(s,id)=>{const m=s.match(new RegExp('id="'+id+'" x1="([.0-9-]+)" y1="([.0-9-]+)" x2="([.0-9-]+)" y2="([.0-9-]+)"'));assert.ok(m,id);return m.slice(1).map(Number)};
test('two-focus distances reproduce the major axis and true ellipse at 505 independent phase states',()=>{
 let states=0,maxRelativeError=0,maxSvgError=0;
 for(const [ri,rf] of [[8e6,16e6],[16e6,8e6],[8e6,8e6],[1e5,1e7],[1e7,1e5]]){
  const t=circularTransfer(4e14,ri,rf), major=ri+rf, eccentricity=Math.abs(rf-ri)/major;
  for(let i=0;i<=100;i++){
   const f=i/100,p=atFraction(t,f),m=ellipseFoci(t,f),svg=ellipseFociDiagram(t,f);
   close(m.a,major/2,1e-6);close(m.b,Math.sqrt(ri*rf),1e-5);close(m.e,eccentricity,1e-14);
   close(m.d1,p.radius,1e-6);close(m.d2,major-p.radius,1e-6);close(m.cx,(ri-rf)/2,1e-6);
   maxRelativeError=Math.max(maxRelativeError,Math.abs(m.sum/major-1));
   close(m.sum/major,1,1e-12);
   const a=point(svg,'gravitational-focus'),b=point(svg,'geometric-focus'),q=point(svg,'foci-current');
   assert.deepEqual(line(svg,'foci-distance-1'),[...a,...q]);assert.deepEqual(line(svg,'foci-distance-2'),[...b,...q]);
   const total=Math.hypot(q[0]-a[0],q[1]-a[1])+Math.hypot(q[0]-b[0],q[1]-b[1]);
   maxSvgError=Math.max(maxSvgError,Math.abs(total-272));close(total,272,0.00025);
   close(Math.abs(a[0]-b[0]),272*eccentricity,.00012);
   assert.match(svg,/role="img" aria-label="Ellipse geometry/);
   if(ri===rf){assert.deepEqual(a,b);assert.match(svg,/Both foci coincide/)}else assert.match(svg,/not a second body/);
   assert.ok(!svg.includes('NaN')&&!svg.includes('Infinity'));states++;
  }
 }
 console.log(JSON.stringify({states,maxRelativeError,maxSvgError}));
});
test('actual classroom entry adds focus panel while preserving all prior panels and eight metrics',async()=>{
 for(const coarse of [false,true]){
  const events={},elements={direction:{value:'out'},time:{value:'0'},percent:{},diagram:{},'velocity-components':{},'coast-energy':{},'coast-momentum':{},'ellipse-foci':{},metrics:{replaceChildren(...items){this.items=items}}};
  for(const id of ['direction','time'])elements[id].addEventListener=(name,fn)=>events[id+':'+name]=fn;
  globalThis.document={getElementById:id=>elements[id],createElement:tag=>({tag,textContent:''})};
  globalThis.matchMedia=q=>({matches:coarse&&q==='(pointer:coarse)'});
  try{
   await import('./lab.mjs?foci='+coarse);
   for(const scenario of ['out','in','same'])for(const percent of [0,25,50,75,100]){
    elements.direction.value=scenario;events['direction:change']();
    elements.time.value=String(percent);events['time:input']();
    const t=circularTransfer(4e14,scenario==='in'?16e6:8e6,scenario==='out'?16e6:8e6),f=percent/100;
    assert.equal(elements['ellipse-foci'].innerHTML,ellipseFociDiagram(t,f));
    assert.equal(elements['coast-momentum'].innerHTML,coastMomentumDiagram(t,f));
    assert.equal(elements['coast-energy'].innerHTML,coastEnergyDiagram(t,f));
    assert.equal(elements['velocity-components'].innerHTML,velocityComponents(t,f));
    assert.equal(elements.diagram.innerHTML,diagram(t,f,coarse?'mobile':'medium'));
    assert.equal(elements.metrics.items.length,16);assert.equal(elements.percent.value,percent+'%');
   }
  }finally{delete globalThis.document;delete globalThis.matchMedia;}
 }
});
