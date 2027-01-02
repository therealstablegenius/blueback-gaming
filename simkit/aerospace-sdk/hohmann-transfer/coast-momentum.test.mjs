import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction,velocityAtFraction} from './transfer.mjs';
import {coastMomentum,coastMomentumDiagram} from './coast-momentum.mjs';
import {diagram} from './diagram.mjs';
import {coastEnergyDiagram} from './coast-energy.mjs';
import {velocityComponents} from './velocity-components.mjs';

const rect=(svg,id)=>{const a=svg.match(new RegExp('id="momentum-'+id+'-rect" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"')); assert.ok(a,id);return a.slice(1).map(Number)};
test('rectangle area shows conservative coast momentum independently of radius and direction',()=>{
 let states=0,maxRel=0,maxArea=0,maxCartesian=0;
 for(const [ri,rf] of [[8e6,16e6],[16e6,8e6],[8e6,8e6],[1e5,1e7],[1e7,1e5]]){
  const t=circularTransfer(4e14,ri,rf), analytic=Math.sqrt(t.mu*2*ri*rf/(ri+rf));
  for(let i=0;i<=100;i++){
   const f=i/100,p=atFraction(t,f),v=velocityAtFraction(t,f),m=coastMomentum(t,f), svg=coastMomentumDiagram(t,f);
   const err=Math.abs(m.specific/analytic-1), cart=Math.abs((p.x*v.vy-p.y*v.vx)/analytic-1);
   maxRel=Math.max(maxRel,err);maxCartesian=Math.max(maxCartesian,cart);assert.ok(err<1e-12&&cart<1e-12);
   const [,y,w,h]=rect(svg,'current'),[,,w0,h0]=rect(svg,'departure');
   assert.ok(w>0&&w<=164.0001&&h>0&&h<=90.0001&&Math.abs(y+h-138)<.00011);
   assert.ok(Math.abs(w-164*p.radius/Math.max(ri,rf))<=.000051);
   assert.ok(Math.abs(h-90*Math.min(ri,rf)/p.radius)<=.000051);
   const areaErr=Math.abs(w*h-w0*h0);maxArea=Math.max(maxArea,areaErr);assert.ok(areaErr<.026);
   assert.match(svg,/role="img" aria-label="Specific angular momentum during coast/);
   assert.ok(!svg.includes('NaN')&&!svg.includes('Infinity'));states++;
  }
 }
 console.log(JSON.stringify({states,maxRel,maxCartesian,maxAreaSvgSquareUnits:maxArea}));
});
test('entry renders momentum at all 30 desktop and touch-model states without modifying existing panels',async()=>{
 for(const coarse of [false,true]){
  const events={},elements={direction:{value:'out'},time:{value:'0'},percent:{},diagram:{},'velocity-components':{},'coast-energy':{},'coast-momentum':{},'ellipse-foci':{},metrics:{replaceChildren(...items){this.items=items}}};
  for(const id of ['direction','time'])elements[id].addEventListener=(name,fn)=>events[id+':'+name]=fn;
  globalThis.document={getElementById:id=>elements[id],createElement:tag=>({tag,textContent:''})};
  globalThis.matchMedia=q=>({matches:coarse&&q==='(pointer:coarse)'});
  try{
   await import('./lab.mjs?momentum='+coarse);
   for(const scenario of ['out','in','same'])for(const percent of [0,25,50,75,100]){
    elements.direction.value=scenario;events['direction:change']();
    elements.time.value=String(percent);events['time:input']();
    const t=circularTransfer(4e14,scenario==='in'?16e6:8e6,scenario==='out'?16e6:8e6),f=percent/100;
    assert.equal(elements['coast-momentum'].innerHTML,coastMomentumDiagram(t,f));
    assert.equal(elements['coast-energy'].innerHTML,coastEnergyDiagram(t,f));
    assert.equal(elements['velocity-components'].innerHTML,velocityComponents(t,f));
    assert.equal(elements.diagram.innerHTML,diagram(t,f,coarse?'mobile':'medium'));
    assert.equal(elements.metrics.items.length,16);assert.equal(elements.percent.value,percent+'%');
   }
  }finally{delete globalThis.document;delete globalThis.matchMedia;}
 }
});
