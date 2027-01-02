import assert from 'node:assert/strict';
import test from 'node:test';
import {circularTransfer,atFraction} from './transfer.mjs';
// Exercise the actual entry module against a minimal DOM fixture, not a browser.
test('actual classroom entry handles both pointer quality profiles and retains all existing metrics',async()=>{
  let count=0;
  for(const coarse of [false,true]){
    const events={}, elements={direction:{value:'out'},time:{value:'0'},percent:{},diagram:{},'velocity-components':{},'coast-energy':{},'coast-momentum':{},'ellipse-foci':{},
      metrics:{replaceChildren(...items){this.items=items}}};
    for(const id of ['direction','time'])elements[id].addEventListener=(name,fn)=>events[id+':'+name]=fn;
    globalThis.document={getElementById:id=>elements[id],createElement:tag=>({tag,textContent:''})};
    globalThis.matchMedia=q=>({matches:coarse&&q==='(pointer:coarse)'});
    try{
      await import('./lab.mjs?profile='+coarse);
      for(const scenario of ['out','in','same']){
        elements.direction.value=scenario;events['direction:change']();
        for(const percent of [0,50,100]){
          elements.time.value=String(percent);events['time:input']();
          const ri=scenario==='in'?16e6:8e6,rf=scenario==='out'?16e6:8e6,
            t=circularTransfer(4e14,ri,rf),p=atFraction(t,percent/100);
          const items=elements.metrics.items;
          assert.equal(elements.percent.value,percent+'%');
          assert.equal(items.length,16);
          const metrics=Object.fromEntries(items.filter((e,i)=>i%2===0).map((e,i)=>[e.textContent,items[i*2+1].textContent]));
          assert.equal(metrics['Departure radius'],(ri/1000).toFixed(2)+' km');
          assert.equal(metrics['Arrival radius'],(rf/1000).toFixed(2)+' km');
          assert.equal(metrics['Total ideal speed change'],t.totalDv.toFixed(2)+' m/s');
          assert.equal(metrics['Coast duration'],(t.coastSeconds/60).toFixed(2)+' min');
          assert.equal(metrics['Elapsed'],(p.elapsedSeconds/60).toFixed(2)+' min');
          assert.equal(metrics['Current radius'],(p.radius/1000).toFixed(2)+' km');
          assert.equal(metrics['Current speed'],p.speed.toFixed(2)+' m/s');
          assert.equal(metrics['Gravity toward focus'],(t.mu/p.radius**2).toFixed(2)+' m/s²');
          const svg=elements.diagram.innerHTML;
          assert.match(svg,/id="velocity-vector"/);assert.match(svg,/id="gravity-vector"/);
          assert.equal(svg.match(/<polyline points="([^"]+)"/)[1].split(' ').length,coarse?25:49);
          count++;
        }
      }
    }finally{delete globalThis.document;delete globalThis.matchMedia;}
  }
  assert.equal(count,18);console.log('18 actual-entry fixture states; no real DOM/browser/input');
});
