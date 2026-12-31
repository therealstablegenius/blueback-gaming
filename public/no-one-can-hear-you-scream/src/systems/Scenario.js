// Original fictional action set pieces. These are game zones, not real-world hazards.
export const SCENARIOS=[
 {name:'Street investigation',tip:'Search the street, then enter the rowhouse.',effect:'none'},
 {name:'Basement pursuit',tip:'The pursuer reacts to running. Use cover and the ladder.',effect:'pursuit'},
 {name:'Cistern crossing',tip:'Green water drains stamina; stay on the central walkway.',effect:'water'},
 {name:'Rail spur escape',tip:'Cross the marked track only when the warning disappears.',effect:'rail'},
 {name:'Evidence gallery',tip:'Find the inscription and solve the symbol lock while avoiding the pursuer.',effect:'cipher'},
 {name:'Boiler catwalk',tip:'Avoid pulsing steam zones and climb to the service landing.',effect:'steam'},
 {name:'Flooded chapel',tip:'The lights fail periodically; use your torch and follow the altar seal.',effect:'blackout'},
 {name:'Iron foundry',tip:'Cross the machinery lanes between power pulses.',effect:'machinery'},
 {name:'Final rescue',tip:'Survive the examination, free Marcus, and escort him out.',effect:'rescue'}
];
export function createScenario(index){return {index,time:0,effect:SCENARIOS[index].effect};}
export function hazardZones(index,t){
 const phase=t%7,active=phase>3&&phase<5.5,warning=phase>1.8&&phase<=3;
 if(index===3)return [{x:0,z:-2,w:4,d:25,active,warning}];
 if(index===5)return [{x:-5,z:-1,w:3,d:5,active,warning},{x:5,z:6,w:3,d:5,active:!active&&phase>5.5,warning:phase>4.5&&phase<=5.5}];
 if(index===7)return [{x:0,z:1,w:5,d:3,active,warning},{x:0,z:-10,w:5,d:3,active,warning}];
 return [];
}
export function stepScenario(state,dt,p,stamina){
 state.time+=dt;const zones=hazardZones(state.index,state.time);let damage=0,drain=0;
 if(state.index===2&&Math.abs(p.x)>5&&Math.abs(p.x)<9&&p.z>-17&&p.z<17&&p.y<.15)drain=10*dt;
 if(p.y<.55&&zones.some(z=>z.active&&Math.abs(p.x-z.x)<z.w/2&&Math.abs(p.z-z.z)<z.d/2))damage=12*dt;
 return {zones,damage,stamina:Math.max(0,stamina-drain),dark:state.index===6&&state.time%9>6};
}
