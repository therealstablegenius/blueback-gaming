import {domains,assessmentHistory} from './cranial-training.js';
import {FSW} from './cranial-flight.js';
export function work(data,transfer=[]){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./cranial-recorder-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=e=>{worker.terminate();e.data.error?reject(Error(e.data.error)):resolve(e.data);};
    worker.onerror=()=>{worker.terminate();reject(Error('The export worker could not load.'));};
    worker.postMessage(data,transfer);
  });
}
export function readFrame(rec,index){
  if(!rec.n)return null;
  const length=Math.min(rec.n,rec.cap);
  const i=((rec.n-length+Math.min(length-1,Math.max(0,Math.floor(index))))%rec.cap)*rec.w;
  return rec.b.slice(i,i+rec.w);
}
export function reviewPanel({root,sim,result,stage,tools,THREE,A,assisted}){
  root.replaceChildren();
  const add=(to,type,text='')=>{const el=document.createElement(type);el.textContent=text;to.append(el);return el;};
  const metrics=domains(sim,result),r=sim.rec,last=Math.min(r.n,r.cap)-1;
  add(root,'h3','Technique review');
  const chart=add(root,'div');chart.className='domainChart';
  const c=add(chart,'canvas');c.width=c.height=170;c.setAttribute('aria-hidden','true');
  const ctx=c.getContext('2d');
  function polygon(values,color,fill=false){
    ctx.beginPath();values.forEach((v,i)=>{const theta=i*2*Math.PI/5-Math.PI/2;ctx.lineTo(85+v*15*Math.cos(theta),85+v*15*Math.sin(theta));});
    ctx.closePath();ctx.strokeStyle=color;ctx.stroke();if(fill){ctx.fillStyle='#5ce6ce48';ctx.fill();}
  }
  for(let n=1;n<=5;n++)polygon(Array(5).fill(n),'#455e72');
  polygon(metrics.map(v=>v[1]),'#60f5ce',true);
  const labels=add(chart,'ol');for(const [k,n] of metrics)add(labels,'li',k+' · '+n.toFixed(1)+'/5');
  add(root,'small','Practice estimates in clockwise order from the top. Flow and knowledge use completed stages, errors and response timing as proxies. The original motion score remains separate.');
  const h=add(root,'p','Reading device history…');
  if(!sim.benchmark){
    const row={key:sim.training.config.key,score:result.pct,domains:metrics,assisted,at:Date.now()};
    sim.benchmark=assessmentHistory(row).then(list=>{
      const count=list.length;if(!count)return 'First recorded run in this case and assistance group.';
      const mean=list.reduce((n,a)=>n+a.score,0)/count;
      return count+' prior comparable runs on this device · mean '+mean.toFixed(1)+'% · change '+(result.pct-mean).toFixed(1)+' points.';
    }).catch(()=>'History unavailable. The current debrief still works.');
  }
  sim.benchmark.then(t=>h.textContent=t);
  const output=add(root,'p'),events=add(root,'div');events.className='replayEvents';
  if(last>=0){
    const label=add(root,'label','240 Hz instrument timeline');
    const slider=add(label,'input');slider.type='range';slider.min=0;slider.max=last;slider.value=0;slider.id='timeline';
    const cursor=stage.reviewCursor||new THREE.Mesh(new THREE.SphereGeometry(.19,14,10),
      new THREE.MeshBasicMaterial({color:0x72ffe1,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));
    cursor.renderOrder=999;stage.head.add(cursor);stage.reviewCursor=cursor;
    const origin=readFrame(r,0)[0];
    function show(i){
      slider.value=i;
      const f=readFrame(r,+slider.value),u=f[1]/10,v=f[2]/10;
      output.textContent=f[0].toFixed(3)+' s · '+tools[f[7]].name+' · '+f[4].toFixed(2)+' N · depth '+f[3].toFixed(2)+' mm · '+f[12].toFixed(1)+' mL model loss';
      cursor.position.fromArray(A.uvPoint(u,v,-.06,[0,0,0]));cursor.visible=true;
      const point=stage.head.localToWorld(cursor.position.clone());
      Object.assign(stage.view,{x:point.x-stage.site.x,y:point.y-stage.site.y,dist:17});
    }
    let raf=0;
    const play=add(root,'button','Play path'),view=add(root,'button','Inspect 3D point');
    const stop=()=>{cancelAnimationFrame(raf);raf=0;play.textContent='Play path';};
    slider.oninput=()=>{stop();show(slider.value);};
    play.onclick=()=>{
      if(raf){stop();return;}
      const start=performance.now(),offset=+slider.value>=last?0:+slider.value;
      play.textContent='Pause';
      function tick(t){const n=offset+Math.floor((t-start)*FSW.HZ/1000);show(Math.min(last,n));if(n<last)raf=requestAnimationFrame(tick);else stop();}
      raf=requestAnimationFrame(tick);
    };
    view.onclick=()=>{show(slider.value);root.closest('dialog').close();};
    root.closest('dialog').addEventListener('close',stop,{once:true});
    const ordered=[...sim.training.events,...sim.log.filter(e=>e.kind==='warn'&&!sim.training.events.some(a=>Math.abs(a.t-e.t)<.02))].sort((a,b)=>a.t-b.t);
    for(const event of ordered.filter(e=>e.t>=origin-.001)){
      const b=add(events,'button',event.t.toFixed(3)+' s · '+event.text);
      b.onclick=()=>{stop();show(Math.round((event.t-origin)*FSW.HZ));};
    }
    if(!events.childElementCount)add(events,'small','No marked events in this recording.');
    show(0);add(root,'small','The cursor replays recorded instrument coordinates over the final model. Opening the 3D view keeps your selected point. Use Finish to return.');
  }else output.textContent='No frames recorded.';
  const label=add(root,'label','Compare up to four local NDJSON recordings'),input=add(label,'input');
  input.type='file';input.multiple=true;input.accept='.ndjson';input.id='compare';
  const readout=add(root,'div');readout.className='comparison';
  input.onchange=async()=>{
    readout.replaceChildren();const table=add(readout,'table'),head=add(table,'tr');
    for(const key of ['File','Case / seed','Length','Peak','Contact','Loss','Assisted'])add(head,'th',key);
    for(const f of [...input.files].slice(0,4)){
      try{
        if(f.size>36*1024*1024)throw Error('Limit is 36 MB per file');
        const {summary:x}=await work({type:'compare',text:await f.text()});
        const tr=add(table,'tr');
        for(const text of [f.name,x.id+' / '+x.seed,x.duration.toFixed(1)+' s',x.peak.toFixed(2)+' N',x.contact.toFixed(1)+' s',x.loss.toFixed(1)+' mL',x.assisted?'Yes':'No'])add(tr,'td',text);
      }catch(err){add(readout,'p',f.name+' · '+err.message);}
    }
  };
}
