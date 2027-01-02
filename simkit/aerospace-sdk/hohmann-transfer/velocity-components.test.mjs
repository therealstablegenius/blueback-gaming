import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction,TIERS} from './transfer.mjs';
import {velocityComponents} from './velocity-components.mjs';
import {diagram} from './diagram.mjs';
const close=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b} (±${e})`);
const segment=(svg,id)=>{
  const m=svg.match(new RegExp('id="'+id+'" x1="([\\d.-]+)" y1="([\\d.-]+)" x2="([\\d.-]+)" y2="([\\d.-]+)"'));
  assert.ok(m,id);return m.slice(1).map(Number);
};
const text=(svg,id)=>svg.match(new RegExp('id="'+id+'"[^>]*>([^<]+)'))[1];
test('orthogonal component vectors independently reproduce the original speed and signed radial change',()=>{
  let maxVectorError=0,maxLabelError=0,states=0;
  for(const [ri,rf] of [[8e6,16e6],[16e6,8e6],[8e6,8e6],[1e5,1e7],[1e7,1e5]]){
    const t=circularTransfer(4e14,ri,rf),k=120/Math.sqrt(t.mu/Math.min(ri,rf));
    for(let i=0;i<=100;i++){
      const f=i/100,p=atFraction(t,f),l=atFraction(t,Math.max(0,f-1e-6)),r=atFraction(t,Math.min(1,f+1e-6));
      const radial=i===0||i===100||ri===rf?0:(r.radius-l.radius)/(r.elapsedSeconds-l.elapsedSeconds);
      const prograde=Math.sqrt(t.mu*t.a*(1-t.e*t.e))/p.radius;
      const svg=velocityComponents(t,f),tr=segment(svg,'component-transverse'),ra=segment(svg,'component-radial'),ve=segment(svg,'component-resultant');
      assert.deepEqual(tr.slice(2),ra.slice(0,2));assert.deepEqual(ve.slice(0,2),tr.slice(0,2));assert.deepEqual(ve.slice(2),ra.slice(2));
      close(tr[3],tr[1],0);close(ra[0],ra[2],0);
      const err=Math.hypot(tr[2]-tr[0]-prograde*k,ra[1]-ra[3]-radial*k);
      maxVectorError=Math.max(err,maxVectorError);assert.ok(err<.0011);
      close(Math.hypot(ve[2]-ve[0],ve[3]-ve[1]),p.speed*k,.0011);
      for(const [id,v] of [['transverse-value',prograde],['radial-value',radial],['resultant-value',p.speed]]){
        const actual=Number(text(svg,id).replace('−','-').replace(' m/s',''));
        maxLabelError=Math.max(maxLabelError,Math.abs(actual-v));close(actual,v,.015);
      }
      if(i===0||i===100||ri===rf){assert.equal(text(svg,'radial-value'),'0.00 m/s');assert.equal(ra[1],ra[3]);}
      else assert.equal(Math.sign(ra[1]-ra[3]),Math.sign(rf-ri));
      assert.ok(ve[2]<=210&&ve[3]>=20&&ve[3]<=196,'vector remains within schematic');
      assert.match(svg,/role="img" aria-label="Local velocity components/);
      states++;
    }
  }
  console.log(JSON.stringify({states,maxVectorError,maxLabelError}));
});
test('actual entry updates panel with existing 8 metric rows and unchanged orbit tier',async()=>{
  for(const coarse of [false,true]){
    const events={}, elements={direction:{value:'out'},time:{value:'0'},percent:{},diagram:{},'velocity-components':{},'coast-energy':{},'coast-momentum':{},'ellipse-foci':{},metrics:{replaceChildren(...items){this.items=items}}};
    for(const id of ['direction','time'])elements[id].addEventListener=(name,fn)=>events[id+':'+name]=fn;
    globalThis.document={getElementById:id=>elements[id],createElement:tag=>({tag,textContent:''})};
    globalThis.matchMedia=q=>({matches:coarse&&q==='(pointer:coarse)'});
    try{
      await import('./lab.mjs?components='+coarse);
      for(const scenario of ['out','in','same'])for(const percent of [0,25,50,75,100]){
        elements.direction.value=scenario;events['direction:change']();elements.time.value=String(percent);events['time:input']();
        const t=circularTransfer(4e14,scenario==='in'?16e6:8e6,scenario==='out'?16e6:8e6);
        assert.equal(elements['velocity-components'].innerHTML,velocityComponents(t,percent/100));
        assert.equal(elements.diagram.innerHTML,diagram(t,percent/100,coarse?'mobile':'medium'));
        assert.equal(elements.metrics.items.length,16);assert.equal(elements.percent.value,percent+'%');
      }
    }finally{delete globalThis.document;delete globalThis.matchMedia;}
  }
  console.log('30 actual-entry desktop/coarse fixture states (not actual browser)');
});
