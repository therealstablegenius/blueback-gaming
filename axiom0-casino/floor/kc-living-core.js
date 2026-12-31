// Fictional living-city schedules. No external dispatch, financial, or personal data.
//
// One process, every city: makeLivingCore(population) builds a city's living core — its service
// staff rosters, workplaces, duty rosters, church calendar and congregation — at that city's
// population. The workplace brackets are the Kansas City proportions of the population, so a
// bigger city gets the same working life at its own scale. The module's plain exports are
// Kansas City's own core (50,000), exactly as they have always been; the other cities of the
// living map carry their own instances beside it.
const mod=(n,d)=>((n%d)+d)%d;
export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const SERVICES=Object.freeze({EMS:{count:96,crew:2,asset:'ambulance',roles:['Paramedic','EMT']},POLICE:{count:120,crew:1,asset:'police',roles:['Police officer']},FIRE:{count:192,crew:4,asset:'fire',roles:['Fire captain','Fire engineer','Firefighter','Firefighter']}});
export const ageFor=id=>{let t=(id*7919+17+Math.imul(3,0x9e3779b9))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return 19+Math.floor(((t^(t>>>14))>>>0)/4294967296*70);};
export const PLACES=Object.freeze([
 {id:'hospital',name:'Blueback Community Hospital',hours:'Emergency department 24/7; clinic Mon–Fri 8 AM–5 PM',start:0,end:1440,days:[0,1,2,3,4,5,6],jobs:['Nurse','Hospital technician','Health records clerk','Hospital facilities worker']},
 {id:'school',name:'Blueback Community School',hours:'Mon–Fri 8 AM–3 PM',start:480,end:900,days:[0,1,2,3,4],jobs:['Teacher','School administrator','School support worker','School cook']},
 {id:'bank',name:'Blueback Community Bank (play credits)',hours:'Mon–Fri 9 AM–5 PM; Sat 9 AM–noon',start:540,end:1020,days:[0,1,2,3,4,5],jobs:['Bank teller','Bookkeeper','Bank customer service']},
 {id:'market',name:'Blueback Neighborhood Market',hours:'Daily 8 AM–8 PM',start:480,end:1200,days:[0,1,2,3,4,5,6],jobs:['Market cashier','Stock clerk','Retail manager'],items:[['Groceries',12],['Lunch',8],['School supplies',6]]},
 {id:'cafe',name:'Blueback Community Café',hours:'Daily 7 AM–7 PM',start:420,end:1140,days:[0,1,2,3,4,5,6],jobs:['Cook','Barista','Restaurant server'],items:[['Coffee',3],['Breakfast',7],['Dinner',12]]},
 {id:'church',name:'Branch Howidian Church',hours:'Sunday 10 AM–noon; Tuesday Bible study 7–8:30 PM',start:0,end:1440,days:[1,6],jobs:['Church administrator','Choir director','Church bus driver','Children’s ministry worker','Church custodian']},
 {id:'city',name:'Neighborhood services and businesses',hours:'Varied staffed shifts',start:0,end:1440,days:[0,1,2,3,4,5,6],jobs:['Electrician','Mechanic','Bus driver','Library clerk','Warehouse worker','Software technician','Gardener','Home care worker','Small business owner','Community mentor','Building maintenance worker']},
]);
export function churchEvent(minute){const day=mod(Math.floor(minute/1440),7),m=mod(Math.floor(minute),1440);return day===6&&m>=600&&m<720?'Sunday service':day===1&&m>=1140&&m<1230?'Tuesday Bible study':null;}
export function isOpen(place,minute){const d=mod(Math.floor(minute/1440),7),m=mod(minute,1440);if(place.id==='church')return !!churchEvent(minute);return place.days.includes(d)&&m>=place.start&&m<(place.id==='bank'&&d===5?720:place.end);}
export function onSafetyDuty(shift,minute){let d=Math.floor(minute/1440),m=mod(minute,1440);if(m<360)d--;return (mod(d,4)<2?0:2)+(m>=360&&m<1080?0:1)===shift;}
export class PlayWallet{constructor(saved){this.balance=Number.isSafeInteger(saved?.balance)&&saved.balance>=0?saved.balance:100;this.receipts=Array.isArray(saved?.receipts)?saved.receipts.slice(-40):[];}buy(placeId,itemIndex,minute){const p=PLACES.find(p=>p.id===placeId),item=p?.items?.[itemIndex];if(!item||!isOpen(p,minute)||this.balance<item[1])return null;this.balance-=item[1];const receipt={place:p.name,item:item[0],price:item[1],minute,source:'SIM'};this.receipts.push(receipt);this.receipts=this.receipts.slice(-40);return receipt;}snapshot(){return {balance:this.balance,receipts:this.receipts.slice()};}}

/** A city's living core at its own population. Kansas City's is built with 50,000 below. */
export function makeLivingCore(POPULATION){
 const staff=new Map(),units=[];
 let cursor=0;
 for(const [service,s] of Object.entries(SERVICES))for(let shift=0;shift<4;shift++)for(let n=0;n<s.count/4/s.crew;n++){
  const unit={id:'SIM-'+service+'-'+String.fromCharCode(65+shift)+'-'+String(n+1).padStart(2,'0'),service,asset:s.asset,shift,crew:[]};
  for(let i=0;i<s.crew;i++){let id;do{id=mod(17+cursor++*7919,POPULATION);}while(ageFor(id)<21||ageFor(id)>65);unit.crew.push(id);staff.set(id,{service,shift,unit:unit.id,job:s.roles[i],place:service.toLowerCase()});}
  units.push(unit);
 }
 // The Kansas City workplace brackets, as proportions of the population (of 50,000 in KC).
 const CUTS=[6500,10500,12300,19000,23200,23300].map(x=>x*POPULATION/50000);
 function occupation(id){if(!Number.isInteger(id)||id<0||id>=POPULATION)return null;const s=staff.get(id);if(s)return s;const v=mod(id*7919+17,POPULATION),place=PLACES[v<CUTS[0]?0:v<CUTS[1]?1:v<CUTS[2]?2:v<CUTS[3]?3:v<CUTS[4]?4:v<CUTS[5]?5:6];return {job:place.jobs[mod(v,place.jobs.length)],place:place.id,offset:mod(v,4),volunteer:ageFor(id)>74};}
 function onDuty(id,minute){const o=occupation(id);if(!o)return false;if(o.service)return onSafetyDuty(o.shift,minute);const d=mod(Math.floor(minute/1440),7),m=mod(minute,1440),p=PLACES.find(p=>p.id===o.place);if(o.place==='church')return !!churchEvent(minute);if(o.place==='hospital')return Math.floor(m/480)===o.offset%3&&mod(d+o.offset,7)<5;if(!isOpen(p,minute))return false;if(o.place==='school'||o.place==='bank')return true;return mod(d+o.offset,7)<5&&m>=p.start+(o.offset%2)*240&&m<Math.min(p.end,p.start+(o.offset%2)*240+480);}
 function rosterDay(id,day){const o=occupation(id);if(o.service){const start=o.shift%2?1080:360;return onSafetyDuty(o.shift,day*1440+start)?(start===360?'6 AM–6 PM':'6 PM–6 AM (next day)'):'Off';}const ranges=[];let start=null;for(let m=0;m<=1440;m+=30){const active=m<1440&&onDuty(id,day*1440+m);if(active&&start===null)start=m;if(!active&&start!==null){const fmt=x=>String(Math.floor(x/60)%24).padStart(2,'0')+':'+String(x%60).padStart(2,'0');ranges.push(fmt(start)+'–'+fmt(m));start=null;}}return ranges.join(', ')||'Off';}
 function populationStats(minute){const counts={};let working=0;for(let id=0;id<POPULATION;id++){const o=occupation(id);counts[o.place]=(counts[o.place]||0)+1;if(onDuty(id,minute))working++;}return {total:POPULATION,working,off:POPULATION-working,counts};}
 // Deterministic voluntary attendance, capped at 400 including one visitor seat.
 function congregation(minute,faithFor){if(!churchEvent(minute))return [];const day=Math.floor(minute/1440),out=[];for(let n=0;n<POPULATION&&out.length<399;n++){const id=mod(n*7919+day*1777,POPULATION);if(!onDuty(id,minute)&&faithFor(id)>=60)out.push(id);}return out;}
 function eligibleUnit(service,minute,busy){return units.find(u=>u.service===service&&onSafetyDuty(u.shift,minute)&&!busy.has(u.id))||null;}
 return {POPULATION,staff,units,ageFor,PLACES,SERVICES,DAYS,churchEvent,isOpen,onSafetyDuty,PlayWallet,occupation,onDuty,rosterDay,populationStats,congregation,eligibleUnit};
}

// Kansas City's own living core, exported exactly as this module has always exported it.
const KC_CORE=makeLivingCore(50000);
export const POPULATION=KC_CORE.POPULATION, staff=KC_CORE.staff, units=KC_CORE.units;
export const occupation=KC_CORE.occupation, onDuty=KC_CORE.onDuty, rosterDay=KC_CORE.rosterDay,
  populationStats=KC_CORE.populationStats, congregation=KC_CORE.congregation, eligibleUnit=KC_CORE.eligibleUnit;
