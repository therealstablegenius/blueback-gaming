import {CALIBRATION, MonitorAudio, SimMonitorEngine, MONITOR_STATES, RHYTHMS, generateStripSamples, caliperIntervalSec, getMasterySummary} from './ekg-kit.js';
import {oxygenAt} from './ekg-gauntlet.js';

export class StripCanvas {
  constructor(canvas,readout,scale,{monitor=false,bars=[],toggle=null}={}) {
    Object.assign(this,{canvas,readout,scale,monitor,toggle,enabled:monitor,time:0,seconds:10,cal:[1.2,2],next:0});
    this.ctx=canvas.getContext('2d');
    this.grid=document.createElement('canvas');
    this.bars=[0,1].map(i=>{
      const b=bars[i]||document.createElement('button');
      if(!bars[i]) canvas.parentElement.append(b);
      b.type='button';b.className='caliper';b.dataset.label='C'+(i+1);
      b.setAttribute('role','slider');b.setAttribute('aria-label','Caliper '+(i+1));
      b.setAttribute('aria-valuemin','0');b.setAttribute('aria-orientation','horizontal');
      b.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;b.setPointerCapture(e.pointerId);e.preventDefault();b.focus({preventScroll:true});};
      b.onpointermove=e=>{if(b.hasPointerCapture(e.pointerId))this.at(i,e.clientX);};
      b.onpointerup=b.onpointercancel=e=>{if(b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId);};
      b.onkeydown=e=>{
        const step=e.shiftKey?.04:.004;
        const cmds={Home:0,End:this.seconds,ArrowRight:this.cal[i]+step,ArrowLeft:this.cal[i]-step,
          ArrowUp:this.cal[i]+step,ArrowDown:this.cal[i]-step};
        if(Object.hasOwn(cmds,e.key)){e.preventDefault();this.move(i,cmds[e.key]);}
      };
      return b;
    });
    canvas.onclick=e=>{if(this.enabled && this.at(this.next,e.clientX,true)) this.next=1-this.next;};
    if(toggle) toggle.onclick=()=>{this.enabled=!this.enabled;toggle.setAttribute('aria-pressed',String(this.enabled));this.next=0;this.measure();};
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);
    this.measure();
  }
  destroy(){this.observer.disconnect();}
  at(i,clientX,tap=false) {
    const r=this.canvas.getBoundingClientRect();
    if(!r.width)return false;
    const time=((clientX-r.left)*this.width/r.width-this.margin)/this.pps;
    if(tap && time<0) return false;
    this.move(i,time);return true;
  }
  move(i,t){this.cal[i]=Math.max(0,Math.min(this.seconds,t));this.measure();}
  measure() {
    this.bars.forEach((b,i)=>{
      b.hidden=!this.enabled;
      b.style.left=(this.margin+this.cal[i]*this.pps||0)+'px';
      b.dataset.x=String(this.cal[i]*(this.pps||1));
      b.setAttribute('aria-valuemax',String(this.seconds));b.setAttribute('aria-valuenow',this.cal[i].toFixed(3));
      b.setAttribute('aria-valuetext',Math.round(this.cal[i]*1000)+' milliseconds');
    });
    const v=caliperIntervalSec(this.cal[0],this.cal[1],1);
    this.readout.textContent=this.enabled?v.ms+' ms · '+(v.ms/40).toFixed(1)+' boxes'+(v.bpmFromRr?' · '+v.bpmFromRr+' bpm if R–R':''):'';
  }
  set(strip){this.strip=strip;this.time=0;this.next=0;this.resize();}
  resize() {
    const c=this.canvas,w=c.clientWidth,h=c.clientHeight;
    if(!w||!h||!this.strip) return;
    this.width=w;this.height=h;const ratio=Math.min(2,devicePixelRatio||1);
    c.width=this.grid.width=Math.round(w*ratio);c.height=this.grid.height=Math.round(h*ratio);
    this.seconds=w<600?6:10;
    this.mm=w/(this.seconds*CALIBRATION.mmPerSec+(this.monitor?0:10));
    this.pps=25*this.mm;this.margin=this.monitor?0:10*this.mm;
    this.cal=this.cal.map(t=>Math.min(t,this.seconds));
    const gain=10*this.strip.gainScale;
    this.scale.textContent='25 mm/s · '+gain+' mm/mV · '+this.seconds+' s · 40 ms / box';
    const g=this.grid.getContext('2d'),mm=this.mm;
    for(const x of [this.ctx,g]) x.setTransform(c.width/w,0,0,c.height/h,0,0);
    this.baseline=Math.round(h*.61/(mm*5))*mm*5;
    g.fillStyle=this.monitor?'#061312':'#fff8f5';g.fillRect(0,0,w,h);
    for(let i=0;i<=Math.ceil(Math.max(w,h)/mm);i++) {
      g.strokeStyle=this.monitor?(i%5?'#12302a':'#1c4740'):(i%5?'#f6dada':'#e39d9d');
      g.lineWidth=i%5?.5:.9;g.beginPath();g.moveTo(i*mm,0);g.lineTo(i*mm,h);
      g.moveTo(0,i*mm);g.lineTo(w,i*mm);g.stroke();
    }
    if(!this.monitor){
      const y=this.baseline;
      g.beginPath();g.strokeStyle='#283a54';g.lineWidth=1.5;
      g.moveTo(mm,y);g.lineTo(2*mm,y);g.lineTo(2*mm,y-10*mm);g.lineTo(7*mm,y-10*mm);
      g.lineTo(7*mm,y);g.lineTo(9*mm,y);g.stroke();
      g.fillStyle='#984747';for(let s=0;s<=this.seconds;s+=3)g.fillRect(this.margin+s*this.pps-1,0,2,8);
    }
    this.measure();this.draw(this.time);
  }
  draw(time=0,artifact=false) {
    this.time=time;
    if(!this.strip || !this.width) return;
    const {samples,sampleRate,gainScale}=this.strip,w=this.width,h=this.height,ctx=this.ctx;
    ctx.drawImage(this.grid,0,0,w,h);
    ctx.strokeStyle=this.monitor?'#48f3a5':'#142233';ctx.lineWidth=this.monitor?1.9:1.5;
    ctx.beginPath();
    const start=this.monitor?10+time-this.seconds:0;
    const steps=Math.ceil(this.seconds*sampleRate);
    let y;
    for(let i=0;i<=steps;i++) {
      const t=start+i/sampleRate,x=this.margin+i*this.pps/sampleRate;
      const v=artifact && t>=10 ? .68*Math.sin(t*55)*Math.exp(-3*(t-10)) :
        samples[Math.min(samples.length-1,Math.max(0,Math.round(t*sampleRate)))];
      y=this.baseline-v*this.mm*gainScale*10;
      i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.stroke();
    if(this.monitor){ctx.fillStyle='#edfff7';ctx.beginPath();ctx.arc(w-3,y,3,0,Math.PI*2);ctx.fill();}
  }
}

export function mountEkgKit({canvas,caliperAEl,caliperBEl,caliperReadoutEl,liveRegionEl,onStateChange,duckRadioFn,
    scaleEl=document.querySelector('#ekg-calibration'),onTick=()=>{},onPost=()=>{}}) {
  const plot=new StripCanvas(canvas,caliperReadoutEl,scaleEl,{monitor:true,bars:[caliperAEl,caliperBEl]});
  const audio=new MonitorAudio();audio.setRadioDucker(duckRadioFn);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let shown=true,previous=null,last=0,raf=0,startTime=0,post=null,postTime=0,lastDraw=-1;
  const visible=()=>shown&&!document.hidden;
  const engine=new SimMonitorEngine(undefined,snap=>{
    if(snap.scenario && previous!==snap.scenario) {
      previous=snap.scenario;post=null;startTime=engine.elapsedSec;last=performance.now();lastDraw=-1;
      plot.set(generateStripSamples(previous,70));
    } else if(!snap.scenario) {
      previous=null;post=null;plot.set(generateStripSamples(RHYTHMS[0],12));
    }
    if(snap.state===MONITOR_STATES.DEBRIEF && snap.lastDebrief?.post.postShockArtifactSec) {
      post=snap.lastDebrief.post;postTime=0;last=performance.now();
    }
    if(liveRegionEl && snap.lastDebrief) liveRegionEl.textContent=snap.lastDebrief.msg;
    onStateChange?.(snap);
    sync();
  });
  function sync(){
    const active=engine.state===MONITOR_STATES.ACTIVE && visible();
    audio.syncActiveScenario(active);
    if((active||post&&visible())&&!raf){last=performance.now();raf=requestAnimationFrame(frame);}
    else if(!active && (!post||!visible()) && raf) {cancelAnimationFrame(raf);raf=0;}
  }
  function frame(now) {
    if(!visible()){raf=0;return;}
    const dt=Math.max(0,(now-last)/1000);last=now;
    if(post) {
      postTime+=dt;
      if(postTime>=post.postShockArtifactSec||reduced.matches){
        plot.set(generateStripSamples(post,12));onPost(post);post=null;raf=0;return;
      }
      plot.draw(postTime,true);
    } else if(engine.state===MONITOR_STATES.ACTIVE) {
      const before=engine.scenario;
      engine.tick(dt);
      let time=engine.elapsedSec-startTime;
      if(time>59.9){startTime=engine.elapsedSec;time=0;plot.set(generateStripSamples(engine.scenario,70));}
      const s=engine.scenario;
      const o2=oxygenAt(s,engine.elapsedSec);
      if(before===s && (!s.blindCall||engine.pulseChecked) && plot.strip.qrsTimes.some(t=>t>10+time-dt && t<=10+time))
        audio.playQrsBeep(o2,s.telemetry.pulse==='absent');
      if(!reduced.matches && now-lastDraw>=1000/40){plot.draw(time);lastDraw=now;}
      onTick(engine.elapsedSec,o2);
    } else {raf=0;return;}
    raf=requestAnimationFrame(frame);
  }
  function setVisible(v){shown=v;if(v)plot.resize();sync();}
  function pause(){setVisible(false);}
  function resume(){setVisible(!canvas.closest('[hidden]'));}
  document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',pause);window.addEventListener('pageshow',resume);
  plot.set(generateStripSamples(RHYTHMS[0],12));
  return {engine,audio,plot,startNextScenario:()=>engine.startNext(),setVisible,updateCalipers:()=>plot.measure(),
    reviewOriginal(){post=null;sync();plot.set(generateStripSamples(engine.base,12));},
    destroy(){pause();plot.destroy();audio.ctx?.close();document.removeEventListener('visibilitychange',sync);
      window.removeEventListener('pagehide',pause);window.removeEventListener('pageshow',resume);}};
}
export function createModeController({engine,modeSelectEl,unlockNoticeEl,liveRegionEl}) {
  function syncUi(){
    const m=getMasterySummary();
    for(const [id,title] of [['stress','Stress Mode'],['gauntlet','Gauntlet']]){
      const o=modeSelectEl.querySelector('option[value="'+id+'"]');
      if(o){o.disabled=!m.stressUnlocked;o.textContent=title+(o.disabled?' · locked':'');}
    }
    modeSelectEl.disabled=engine.state===MONITOR_STATES.ACTIVE;
    unlockNoticeEl.textContent='Base mastery '+m.base.mastered+'/'+m.base.total+' · '+m.base.pct+'% · '+
      (m.stressUnlocked?'Stress Mode unlocked':'Reach 80% to unlock Stress Mode');
  }
  modeSelectEl.onchange=()=>{
    if(!engine.setMode(modeSelectEl.value)) {
      modeSelectEl.value=engine.mode;liveRegionEl.textContent='Finish the case or reach 80% base mastery first.';
    }
    syncUi();
  };
  syncUi();return {syncUi};
}
