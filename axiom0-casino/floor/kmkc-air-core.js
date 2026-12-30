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
    const out=[], hadTracks=this.tracks.size>0;
    for(const [id,{a,b}] of this.tracks){
      // Reapply the ingress clock-skew bound on display; a wall-clock rollback
      // must not keep a now-future observation rendered until time catches up.
      if(b.ts_ms>now+2000||now-b.ts_ms>STALE_MS){this.tracks.delete(id);continue;}
      const t=a.ts_ms===b.ts_ms?1:Math.max(0,Math.min(1,(now-BUFFER_MS-a.ts_ms)/(b.ts_ms-a.ts_ms)));
      out.push({...b,lat:lerp(a.lat,b.lat,t),lon:lerp(a.lon,b.lon,t),alt_msl_m:lerp(a.alt_msl_m,b.alt_msl_m,t),heading_deg:(a.heading_deg+angle(a.heading_deg,b.heading_deg)*t+360)%360});
    }
    // Distinguish a previously displayed observation that expired from a
    // newly received AVAILABLE snapshot with zero eligible observations.
    if(hadTracks&&!this.tracks.size)this.state='STALE';
    return out;
  }
  reset(){this.tracks.clear();this.state='NOT_CONFIGURED';this.attribution='';}
}


// Fictional airport traffic, independent of observed positions and provider availability.
// Entertainment-only; deliberately no operational planning or real identifiers.
export const SIM_CYCLE_SECONDS=90;
export function sampleAirportTraffic(runway,time){
  const {a,b}=runway,length=Math.hypot(b.x-a.x,b.z-a.z);
  if(!Number.isFinite(length)||length<1900||!Number.isFinite(time))throw new Error('Invalid SIM runway/time');
  const u=((time%SIM_CYCLE_SECONDS)+SIM_CYCLE_SECONDS)%SIM_CYCLE_SECONDS;
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  const td=length*.20,v=38,glide=Math.tan(Math.PI/60);
  const runwayY=d=>a.y+(b.y-a.y)*Math.max(0,Math.min(1,d/length));
  const stop=td+v*20/2,launch=stop+v*20/2;
  let d,h=0,speed=0,pitch=0,phase,visible=true;
  if(u<14){d=td-v*(18-u);h=v*(14-u)*glide+v*4*glide/2;speed=v;pitch=-Math.PI/60;phase='APPROACH';}
  else if(u<18){const left=18-u;d=td-v*left;h=v*glide*left*left/8;speed=v;pitch=.04*(1-left/4);phase='FLARE';}
  else if(u<38){const t=u-18;d=td+v*t-v*t*t/40;speed=v*(1-t/20);phase='ROLLOUT';}
  else if(u<43){d=stop;phase='STOPPED';}
  else if(u<63){const t=u-43;d=stop+v*t*t/40;speed=v*t/20;phase='TAKEOFF_ROLL';}
  else if(u<83){const t=u-63;d=launch+v*t;h=v*Math.tan(.08)*(t-1+Math.exp(-t));speed=v;pitch=.08*(1-Math.exp(-t));phase='CLIMB';}
  else {d=launch+v*20;h=v*Math.tan(.08)*(19+Math.exp(-20));phase='RESET';visible=false;}
  return {source:'SIM',phase,visible,x:a.x+dx*d,z:a.z+dz*d,y:runwayY(d)+h,heading:Math.atan2(dx,-dz),speed,pitch,distance:d,height:h};
}
