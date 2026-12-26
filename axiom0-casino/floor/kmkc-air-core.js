// Shared rendering-independent observed-track buffer for civilian game scenes.
export const STALE_MS=45000, BUFFER_MS=10000;
const angle=(a,b)=>((b-a+540)%360)-180;
const lerp=(a,b,t)=>a+(b-a)*t;
const valid=p=>p&&p.source==='OBSERVED'&&typeof p.id==='string'&&[p.lat,p.lon,p.alt_msl_m,p.heading_deg,p.ts_ms].every(Number.isFinite);
export class ObservedAirBuffer{
  constructor(){this.tracks=new Map();this.state='NOT_CONFIGURED';this.attribution='';}
  ingest(frame,now){
    this.state=frame?.source==='OBSERVED'?frame.state:'UNAVAILABLE';
    this.attribution=typeof frame?.attribution==='string'?frame.attribution:'';
    if(this.state!=='AVAILABLE'||!Array.isArray(frame.tracks)){this.tracks.clear();return;}
    const seen=new Set();
    for(const p of frame.tracks.slice(0,48)){
      if(!valid(p)||p.ts_ms>now+2000||now-p.ts_ms>STALE_MS)continue;
      seen.add(p.id);
      const old=this.tracks.get(p.id);
      if(!old)this.tracks.set(p.id,{a:p,b:p});
      else if(p.ts_ms>old.b.ts_ms)this.tracks.set(p.id,{a:old.b,b:p});
    }
    for(const id of this.tracks.keys())if(!seen.has(id))this.tracks.delete(id);
  }
  positions(now){
    if(this.state!=='AVAILABLE')return [];
    const out=[];
    for(const [id,{a,b}] of this.tracks){
      if(now-b.ts_ms>STALE_MS){this.tracks.delete(id);continue;}
      const t=a.ts_ms===b.ts_ms?1:Math.max(0,Math.min(1,(now-BUFFER_MS-a.ts_ms)/(b.ts_ms-a.ts_ms)));
      out.push({...b,lat:lerp(a.lat,b.lat,t),lon:lerp(a.lon,b.lon,t),alt_msl_m:lerp(a.alt_msl_m,b.alt_msl_m,t),heading_deg:(a.heading_deg+angle(a.heading_deg,b.heading_deg)*t+360)%360});
    }
    return out;
  }
  reset(){this.tracks.clear();this.state='NOT_CONFIGURED';this.attribution='';}
}

// Deterministic fictional runway demonstration, not a flight planner or an observed trace.
// Linear runway plane, smooth approach/flare and bounded deceleration. Nose points down -Z.
export const DEMO_CYCLE=62;
export function sampleLanding(runway,time){
  const a=runway.a,b=runway.b,length=Math.hypot(b.x-a.x,b.z-a.z);
  if(!(length>1000))throw new Error('invalid demo runway');
  const ux=(b.x-a.x)/length,uz=(b.z-a.z)/length;
  const t=((time%DEMO_CYCLE)+DEMO_CYCLE)%DEMO_CYCLE;
  const touchdown=length*.18, approach=18,flare=4,roll=22,park=DEMO_CYCLE;
  const v=42, touchdownT=approach+flare, rollDist=v*roll/2;
  const glide=Math.tan(3*Math.PI/180);
  const runwayY=d=>a.y+(b.y-a.y)*Math.max(0,Math.min(1,d/length));
  let d,height,speed,phase,pitch=0;
  if(t<approach){d=touchdown-v*(touchdownT-t);height=v*(approach-t)*glide+v*flare*glide*.5;speed=v;phase='APPROACH';pitch=-3*Math.PI/180;}
  else if(t<touchdownT){const left=touchdownT-t;d=touchdown-v*left;height=v*glide*left*left/(2*flare);speed=v;phase='FLARE';pitch=(1-left/flare)*.045;}
  else if(t<touchdownT+roll){const u=t-touchdownT;d=touchdown+v*u-v*u*u/(2*roll);height=0;speed=Math.max(0,v*(1-u/roll));phase='ROLLOUT';}
  else {d=touchdown+rollDist;height=0;speed=0;phase='COMPLETE';}
  return {x:a.x+ux*d,z:a.z+uz*d,y:runwayY(d)+height,heading:Math.atan2(ux,-uz),speed,phase,pitch,visible:t<park-6,source:'SIM'};
}
export class SimATCRadio{
  constructor({synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance,onStatus=()=>{}}={}){this.synth=synth;this.Utterance=Utterance;this.onStatus=onStatus;this.enabled=false;this.pending=false;this.generation=0;}
  toggle(){
    this.generation++;this.enabled=!this.enabled;
    if(!this.enabled){this.pending=false;this.onStatus('SIM ATC off');return false;}
    if(!this.synth||!this.Utterance){this.enabled=false;this.onStatus('SIM ATC unavailable on this device');return false;}
    this.onStatus('SIM ATC on · fictional voice');
    this.say('Simulation radio check. Fictional aircraft demonstration only.');return true;
  }
  say(text){
    if(!this.enabled||this.pending||this.synth.speaking)return false;
    const generation=this.generation;
    try{const u=new this.Utterance(text);u.lang='en-US';u.rate=.92;u.volume=.8;this.pending=true;
      u.onstart=()=>{if(generation===this.generation)this.onStatus('SIM ATC · speaking');};
      u.onend=()=>{if(generation===this.generation){this.pending=false;this.onStatus('SIM ATC on · fictional voice');}};
      u.onerror=()=>{if(generation===this.generation){this.pending=false;this.onStatus('SIM ATC playback failed · tap to retry');this.enabled=false;}};
      this.synth.speak(u);return true;
    }catch{this.pending=false;this.enabled=false;this.onStatus('SIM ATC unavailable');return false;}
  }
  phase(phase){
    const text={APPROACH:'Simulation flight one, approaching the demonstration runway.',FLARE:'Simulation flight one, landing.',ROLLOUT:'Simulation flight one, wheels down.',COMPLETE:'Simulation flight one, landing demonstration complete.'}[phase];
    if(text)this.say(text);
  }
}
