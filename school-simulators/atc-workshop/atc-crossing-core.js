// Abstract miniature board: integer quarter-board-unit steps, not actual ATC, airports or aircraft dynamics.
export const IDS=Object.freeze(['amber','azure']);
export const TICK_HZ=60, START=-72, END=72, GATE=-24, CLEAR=24, STALE=12, MAX_TICKS=18000;
const good=id=>IDS.includes(id);
export function initial(){
 return {tick:0,owner:null,queue:0,tracks:Object.fromEntries(IDS.map(id=>[id,{p:START,requested:false,order:0,link:true,seen:0,done:false}]))};
}
export function command(s,id,action){
 if(s.tick>=MAX_TICKS||!good(id)||!['request','hold','drop','restore'].includes(action))return false;
 const t=s.tracks[id];if(t.done)return false;
 if(action==='request'){if(!t.link||s.tick-t.seen>STALE)return false;if(!t.requested){t.requested=true;t.order=++s.queue;} }
 else if(action==='hold'){t.requested=false;t.order=0;}
 else if(action==='drop'){t.link=false;t.requested=false;t.order=0;}
 else {t.link=true;t.seen=s.tick;/* an explicit new request is always required */}
 return true;
}
export function step(s){
 if(s.tick>=MAX_TICKS||(s.tracks.amber.done&&s.tracks.azure.done))return s;
 s.tick++;
 for(const id of IDS){const t=s.tracks[id];if(t.link)t.seen=s.tick;}
 // Single authority; no release while a held or unobserved marker owns the zone.
 if(!s.owner){
  let best=null;
  for(const id of IDS){const t=s.tracks[id];if(t.p===GATE&&t.requested&&t.link&&(!best||t.order<s.tracks[best].order))best=id;}
  if(best)s.owner=best;
 }
 for(const id of IDS){
  const t=s.tracks[id];
  if(t.done||!t.requested||!t.link||s.tick-t.seen>STALE)continue;
  if(t.p===GATE&&s.owner!==id)continue;
  t.p=Math.min(END,t.p+1);
  if(s.owner===id&&t.p>=CLEAR)s.owner=null;
  if(t.p===END){t.done=true;t.requested=false;t.order=0;}
 }
 return s;
}
export function advance(s,count){if(!Number.isInteger(count)||count<0||count>60)throw new RangeError('bounded batch');for(let i=0;i<count;i++)step(s);return s;}
export function position(id,t){if(!good(id))throw new RangeError('marker');return id==='amber'?[t.p/4,0]:[0,t.p/4];}
export function status(s,id){const t=s.tracks[id];if(t.done)return 'Complete';if(!t.link)return s.tick-t.seen>STALE?'Observation stale · held':'Signal missing · held';if(!t.requested)return 'Held';if(t.p===GATE&&s.owner!==id)return 'Waiting for shared gate';if(s.owner===id)return 'Crossing reserved';return 'Moving';}
export const finished=s=>IDS.every(id=>s.tracks[id].done);
// Retain only fixed-size state; no geolocation, IDs from sources, persistence or networking.
