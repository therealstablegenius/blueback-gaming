// An authored course. Distances in metres, lanes -1, 0 and 1. Every
// transmitter can be collected without spending a pulse or taking a hit.
export function route(){
  const items=[];
  function add(kind,lane,at){items.push({kind,x:lane*3,at,taken:false})}
  let index=0;
  const radio=(lane,at)=>{add('radio',lane,at);items.at(-1).index=index++};
  const hazard=(lane,at,kind='walker')=>add(kind,lane,at);
  radio(0,18); hazard(-1,25); hazard(1,34,'wreck');
  hazard(0,59); radio(-1,77); hazard(1,91,'birds'); hazard(-1,108,'wreck');
  radio(1,133); hazard(0,151); hazard(1,165,'birds'); hazard(-1,165,'wreck');
  radio(0,192); hazard(0,218,'wreck'); hazard(1,218);
  hazard(0,239,'birds'); radio(-1,260); hazard(-1,278); hazard(0,278,'wreck');
  hazard(0,306); radio(1,329); hazard(1,354,'wreck'); hazard(-1,354);
  hazard(0,377,'birds'); radio(-1,402); hazard(-1,429,'wreck'); hazard(0,429,'birds');
  hazard(1,449); radio(0,470); hazard(0,489); hazard(-1,489,'birds');
  hazard(1,514,'wreck'); radio(-1,537); hazard(-1,558,'birds'); hazard(1,558);
  hazard(0,579,'wreck'); radio(1,601); hazard(1,625); hazard(0,625,'wreck');
  hazard(-1,651,'birds'); radio(0,676); hazard(-1,695,'wreck');hazard(1,695,'wreck');
  add('exit',0,720);
  return items;
}
export function newRun(){
  return {time:0,distance:0,x:0,lane:0,items:route(),hit:0,bass:0,phase:'ready',lives:3,
    radios:0,collected:new Set(),cool:0,flash:0,notice:'',until:0,event:'',serial:0};
}
export function stepRun(s,dt,c){
  if(s.phase==='lost'||s.phase==='won')return;
  s.phase='play';
  function signal(type,text){s.event=type;s.serial++;s.notice=text;s.until=s.time+1.25}
  s.time+=dt;
  s.lane=Math.max(-1,Math.min(1,s.lane+Number(!!c.pressRight)-Number(!!c.pressLeft)));
  s.x+=Math.max(-16*dt,Math.min(16*dt,3*s.lane-s.x));
  s.distance=Math.min(720,s.distance+dt*(9+s.distance*.004));
  s.hit=Math.max(0,s.hit-1.6*dt);
  s.flash=Math.max(0,s.flash-2*dt);
  s.cool=Math.max(0,s.cool-dt);
  if(c.pressAction&&!s.cool){
    let n=0;
    for(const it of s.items)if(!it.taken&&it.at>=s.distance-1&&it.at<=s.distance+32&&
      (it.kind==='walker'||it.kind==='birds')){it.taken=true;n++}
    s.cool=6;s.flash=1;
    signal('pulse',n?'Pulse clear · '+n+' dispersed':'No creatures within 32 m');
  }
  for(const it of s.items){
    if(it.taken||it.kind==='exit'||it.at>s.distance+.75)continue;
    it.taken=true;
    const dx=Math.abs(s.x-it.x);
    if(it.kind==='radio'){
      if(dx<1.5&&!s.collected.has(it.index)){s.collected.add(it.index);s.onSignal?.(it.index);s.radios++;signal('radio',s.radios===6?'Cave 01 unlocked · Keep moving':'Signal caught · '+s.radios+' radios')}
    }else if(dx<(it.kind==='wreck'?1.72:1.35)&&!s.hit){
      s.lives--;s.hit=1;
      signal('hit',it.kind==='wreck'?'Wreck · Change lanes to dodge':'Hit · Pulse clears creatures');
      if(s.lives===0){s.phase='lost';s.notice='Three hits. Dodge wrecks and pulse before a creature reaches you.';return}
    }
  }
  if(s.distance>=720){
    s.phase=s.radios>=6?'won':'lost';
    s.notice=s.phase==='won'?'You caught '+s.radios+' of 11 signals. Howard has opened the service gate.':'The gate needs six signals. You picked up '+s.radios+' of 11. Follow the cyan beacons.';
  }
}
