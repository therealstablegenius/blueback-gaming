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
