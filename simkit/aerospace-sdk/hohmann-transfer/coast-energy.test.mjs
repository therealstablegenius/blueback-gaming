import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction,TIERS} from './transfer.mjs';
import {coastEnergy,coastEnergyDiagram} from './coast-energy.mjs';
import {diagram} from './diagram.mjs';
import {velocityComponents} from './velocity-components.mjs';

const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b} (±${tol})`);
const bar=(svg,id)=>{
  const m=svg.match(new RegExp('id="energy-'+id+'-bar" x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)"'));
  assert.ok(m,id);return m.slice(1).map(Number);
};
const value=(svg,id)=>{
  const m=svg.match(new RegExp('id="energy-'+id+'-value"[^>]*>([^<]+) MJ/kg'));
  assert.ok(m,id);return Number(m[1].replace('−','-'))*1e6;
};

test('signed energy bars and values reproduce conservation independently across direction and ratio limits',()=>{
  let states=0, maxRelativeError=0, maxBarError=0, maxLabelError=0;
  for(const [ri,rf] of [[8e6,16e6],[16e6,8e6],[8e6,8e6],[1e5,1e7],[1e7,1e5]]){
    const t=circularTransfer(4e14,ri,rf), k=155/(t.mu/Math.min(ri,rf)), constant=-t.mu/(ri+rf);
    let last=null;
    for(let i=0;i<=100;i++){
      const f=i/100,p=atFraction(t,f),e=coastEnergy(t,f),svg=coastEnergyDiagram(t,f);
      // Different arithmetic: infer kinetic by subtracting independently analytic total and potential.
      const potential=-t.mu/p.radius, kinetic=constant-potential;
      for(const [id,expected] of [['kinetic',kinetic],['potential',potential],['total',constant]]){
        const rel=Math.abs(e[id]-expected)/Math.max(1,Math.abs(expected));
        maxRelativeError=Math.max(maxRelativeError,rel);assert.ok(rel<1e-12);
        const [x,,w]=bar(svg,id),delta=expected*k;
        const err=Math.max(Math.abs(x-Math.min(200,200+delta)),Math.abs(w-Math.abs(delta)));
        maxBarError=Math.max(maxBarError,err);assert.ok(err<=.000501);
        const v=value(svg,id);maxLabelError=Math.max(maxLabelError,Math.abs(v-expected));close(v,expected,5000.001);
        assert.ok(x>=44.999&&x+w<=355.001);
      }
      assert.ok(e.kinetic>0&&e.potential<0&&e.total<0);
      if(last&&ri!==rf){const direction=Math.sign(rf-ri);assert.equal(Math.sign(e.potential-last.potential),direction);assert.equal(Math.sign(e.kinetic-last.kinetic),-direction);}
      if(last&&ri===rf){close(e.kinetic,last.kinetic,1e-6);close(e.potential,last.potential,1e-6);}
      last=e;states++;
    }
    assert.match(coastEnergyDiagram(t,.5),/role="img" aria-label="Coast energy per kilogram/);
  }
  console.log(JSON.stringify({states,maxRelativeError,maxBarError,maxLabelErrorJPerKg:maxLabelError}));
});

test('actual entry uses the energy panel for all desktop/coarse scenarios without replacing existing metrics or diagrams',async()=>{
  let states=0;
  for(const coarse of [false,true]){
    const events={}, elements={direction:{value:'out'},time:{value:'0'},percent:{},diagram:{},'velocity-components':{},'coast-energy':{},'coast-momentum':{},'ellipse-foci':{},metrics:{replaceChildren(...items){this.items=items}}};
    for(const id of ['direction','time'])elements[id].addEventListener=(name,fn)=>events[id+':'+name]=fn;
    globalThis.document={getElementById:id=>elements[id],createElement:tag=>({tag,textContent:''})};
    globalThis.matchMedia=q=>({matches:coarse&&q==='(pointer:coarse)'});
    try{
      await import('./lab.mjs?energy='+coarse);
      for(const scenario of ['out','in','same'])for(const percent of [0,25,50,75,100]){
        elements.direction.value=scenario;events['direction:change']();elements.time.value=String(percent);events['time:input']();
        const t=circularTransfer(4e14,scenario==='in'?16e6:8e6,scenario==='out'?16e6:8e6),f=percent/100;
        assert.equal(elements['coast-energy'].innerHTML,coastEnergyDiagram(t,f));
        assert.equal(elements['velocity-components'].innerHTML,velocityComponents(t,f));
        assert.equal(elements.diagram.innerHTML,diagram(t,f,coarse?'mobile':'medium'));
        assert.equal(elements.metrics.items.length,16);assert.equal(elements.percent.value,percent+'%');states++;
      }
    }finally{delete globalThis.document;delete globalThis.matchMedia;}
  }
  console.log(states+' actual-entry desktop/coarse fixture states (not actual browser)');
});
