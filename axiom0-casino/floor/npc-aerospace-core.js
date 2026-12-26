// Original Blueback civil scenery simulation. SI metres/seconds, north = -Z.
// Kinematic coordinated-turn approximation, not a flight trainer, live traffic or ATC.
const STEP = 1 / 30, G = 9.80665, RAD = Math.PI / 180;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const approach = (a, b, max) => a + clamp(b - a, -max, max);
export const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const headingTo = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const finite = n => typeof n === 'number' && Number.isFinite(n);
export const AERO_LIMITS = Object.freeze({ step: STEP, minSpeed: 30, maxSpeed: 66, acceleration: 2, maxBank: 28 * RAD, bankRate: 28 * RAD, maxClimb: 5, minAltitude: 160, maxAltitude: 900 });
const L = AERO_LIMITS;
const validPoint = p => p && [p.x,p.y,p.z].every(finite) && p.y >= L.minAltitude && p.y <= L.maxAltitude;
function remember(a, event, tick) {
  a.memory.push({ event, tick });
  if (a.memory.length > 8) a.memory.shift();
}
export function fictionalRoutes(anchor = {x:0,z:0}, count = 2) {
  if (!finite(anchor.x)||!finite(anchor.z)) throw new TypeError('Invalid fixed anchor');
  const route = (id, y, shift, speed) => {
    const points = [[-360,-380],[420,-380],[420,430],[-360,430]].map(([x,z])=>({x:anchor.x+x+shift,y,z:anchor.z+z+shift}));
    return {id, speed, route:points};
  };
  return [route('BB-A01',250,0,43),route('BB-A02',330,85,47),route('BB-A03',410,-95,51)].slice(0,clamp(Math.floor(count),1,3));
}
export class AerospaceNPCWorld {
  constructor(routes, {wind = {x:3,z:-2}} = {}) {
    if (!Array.isArray(routes)||routes.length<1||routes.length>8||!finite(wind.x)||!finite(wind.z)||Math.hypot(wind.x,wind.z)>12) throw new TypeError('Invalid bounded scenario');
    if (new Set(routes.map(r=>r.id)).size!==routes.length) throw new TypeError('Duplicate pilot ID');
    this.wind={...wind}; this.tick=0; this.accumulator=0; this.droppedTime=0; this.alpha=0;
    this.aircraft=routes.map(r=>{
      if(typeof r.id!=='string'||!r.id||!Array.isArray(r.route)||r.route.length<2||r.route.length>64||!r.route.every(validPoint)||!finite(r.speed)) throw new TypeError('Invalid fictional route');
      const route=r.route.map(p=>({...p}));
      const a={id:r.id,route,target:1,x:route[0].x,y:route[0].y,z:route[0].z,heading:headingTo(route[0],route[1]),speed:clamp(r.speed,L.minSpeed,L.maxSpeed),cruise:clamp(r.speed,L.minSpeed,L.maxSpeed),bank:0,climb:0,pitch:0,intent:'route',yieldUntil:0,avoidAltitude:route[0].y,memory:[],waypoints:0};
      a.previous={x:a.x,y:a.y,z:a.z,heading:a.heading,bank:0,pitch:0};return a;
    }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  }
  perceive() {
    // Prediction of closest horizontal approach, with altitude check. Only synthetic agents.
    for (const a of this.aircraft) {
      const conflict=this.aircraft.some(b=>{
        if(b.id>=a.id)return false;
        const dx=b.x-a.x,dz=b.z-a.z;
        const vx=Math.sin(b.heading)*b.speed-Math.sin(a.heading)*a.speed;
        const vz=-Math.cos(b.heading)*b.speed+Math.cos(a.heading)*a.speed;
        const t=clamp(-(dx*vx+dz*vz)/Math.max(1,vx*vx+vz*vz),0,15);
        return Math.hypot(dx+vx*t,dz+vz*t)<170 && Math.abs((b.y-a.y)+(b.climb-a.climb)*t)<70;
      });
      if(conflict){
        if(a.intent!=='yield'){a.intent='yield';a.avoidAltitude=clamp(a.y+(a.y>800?-110:110),L.minAltitude,L.maxAltitude);remember(a,'yield',this.tick);}
        a.yieldUntil=this.tick+30*12;
      } else if(a.intent==='yield'&&this.tick>=a.yieldUntil){a.intent='route';remember(a,'resume',this.tick);}
    }
  }
  step() {
    if(this.tick%15===0)this.perceive();
    for(const a of this.aircraft){
      const p=a.previous; p.x=a.x;p.y=a.y;p.z=a.z;p.heading=a.heading;p.bank=a.bank;p.pitch=a.pitch;
      let goal=a.route[a.target];
      // Accept a waypoint before its center to allow a coordinated bank instead of snapping.
      const turnRadius=a.speed*a.speed/(G*Math.tan(L.maxBank));
      const acceptance=clamp(turnRadius*.70,85,230);
      if(distance(a,goal)<acceptance){a.target=(a.target+1)%a.route.length;a.waypoints++;remember(a,'waypoint',this.tick);goal=a.route[a.target];}
      const headingError=angleDelta(a.heading,headingTo(a,goal));
      const targetBank=clamp(headingError*.75,-L.maxBank,L.maxBank);
      a.bank=approach(a.bank,targetBank,L.bankRate*STEP);
      a.speed=approach(a.speed,a.intent==='yield'?Math.max(L.minSpeed,a.cruise*.87):a.cruise,L.acceleration*STEP);
      a.heading=angleDelta(0,a.heading+G*Math.tan(a.bank)/a.speed*STEP);
      const altitude=a.intent==='yield'?a.avoidAltitude:goal.y;
      const targetClimb=clamp((altitude-a.y)*.22,-L.maxClimb,L.maxClimb);
      a.climb=approach(a.climb,targetClimb,1.6*STEP);
      a.y=clamp(a.y+a.climb*STEP,L.minAltitude,L.maxAltitude);
      a.pitch=Math.atan2(a.climb,a.speed);
      a.x+=(Math.sin(a.heading)*a.speed+this.wind.x)*STEP;
      a.z+=(-Math.cos(a.heading)*a.speed+this.wind.z)*STEP;
    }
    this.tick++;
  }
  advance(seconds) {
    if(!finite(seconds)||seconds<=0)return 0;
    const accepted=Math.min(seconds,.25);this.droppedTime+=seconds-accepted;
    this.accumulator+=accepted;let steps=0;
    while(this.accumulator+1e-10>=STEP&&steps<8){this.step();this.accumulator=Math.max(0,this.accumulator-STEP);steps++;}
    this.alpha=clamp(this.accumulator/STEP,0,1);return steps;
  }
}
