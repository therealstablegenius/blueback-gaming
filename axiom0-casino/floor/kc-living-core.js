// Fictional living-city schedules. No external dispatch, financial, or personal data.
export const KC_POPULATION=50000, STL_POPULATION=75000, POPULATION=KC_POPULATION+STL_POPULATION;
export const residentCity=id=>id>=KC_POPULATION?'STL':'KC';
const mod=(n,d)=>((n%d)+d)%d;
export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const SERVICES=Object.freeze({EMS:{count:96,crew:2,asset:'ambulance',roles:['Paramedic','EMT']},POLICE:{count:120,crew:1,asset:'police',roles:['Police officer']},FIRE:{count:192,crew:4,asset:'fire',roles:['Fire captain','Fire engineer','Firefighter','Firefighter']}});
export const ageFor=id=>{let t=(id*7919+17+Math.imul(3,0x9e3779b9))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return 19+Math.floor(((t^(t>>>14))>>>0)/4294967296*70);};
export const staff=new Map(),units=[];
let cursor=0;
for(const [service,s] of Object.entries(SERVICES))for(let shift=0;shift<4;shift++)for(let n=0;n<s.count/4/s.crew;n++){
 const unit={id:'SIM-'+service+'-'+String.fromCharCode(65+shift)+'-'+String(n+1).padStart(2,'0'),service,asset:s.asset,shift,crew:[]};
 for(let i=0;i<s.crew;i++){let id;do{id=mod(17+cursor++*7919,KC_POPULATION);}while(ageFor(id)<21||ageFor(id)>65);unit.crew.push(id);staff.set(id,{service,shift,unit:unit.id,job:s.roles[i],place:service.toLowerCase()});}
 units.push(unit);
}
// Append a proportional independent east-side safety roster without changing any KC unit, shift or ID.
let stlCursor=0;
for(const [service,s] of Object.entries(SERVICES))for(let shift=0;shift<4;shift++)for(let n=0;n<s.count*1.5/4/s.crew;n++){
 const unit={id:'SIM-'+service+'-'+String.fromCharCode(65+shift)+'-'+String(n+101),service,asset:s.asset,shift,city:'STL',crew:[]};
 for(let i=0;i<s.crew;i++){let id;do{id=KC_POPULATION+mod(17+stlCursor++*7919,STL_POPULATION);}while(ageFor(id)<21||ageFor(id)>65||staff.has(id));unit.crew.push(id);staff.set(id,{service,shift,unit:unit.id,job:s.roles[i],place:service.toLowerCase()});}
 units.push(unit);
}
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
export function occupation(id){if(!Number.isInteger(id)||id<0||id>=POPULATION)return null;const s=staff.get(id);if(s)return s;const v=id<KC_POPULATION?mod(id*7919+17,KC_POPULATION):Math.floor(mod((id-KC_POPULATION)*7919+17,STL_POPULATION)*KC_POPULATION/STL_POPULATION),place=PLACES[v<6500?0:v<10500?1:v<12300?2:v<19000?3:v<23200?4:v<23300?5:6];return {job:place.jobs[mod(v,place.jobs.length)],place:place.id,offset:mod(v,4),volunteer:ageFor(id)>74};}
export function onSafetyDuty(shift,minute){let d=Math.floor(minute/1440),m=mod(minute,1440);if(m<360)d--;return (mod(d,4)<2?0:2)+(m>=360&&m<1080?0:1)===shift;}
export function onDuty(id,minute){const o=occupation(id);if(!o)return false;if(o.service)return onSafetyDuty(o.shift,minute);const d=mod(Math.floor(minute/1440),7),m=mod(minute,1440),p=PLACES.find(p=>p.id===o.place);if(o.place==='church')return !!churchEvent(minute);if(o.place==='hospital')return Math.floor(m/480)===o.offset%3&&mod(d+o.offset,7)<5;if(!isOpen(p,minute))return false;if(o.place==='school'||o.place==='bank')return true;return mod(d+o.offset,7)<5&&m>=p.start+(o.offset%2)*240&&m<Math.min(p.end,p.start+(o.offset%2)*240+480);}
export function rosterDay(id,day){const o=occupation(id);if(o.service){const start=o.shift%2?1080:360;return onSafetyDuty(o.shift,day*1440+start)?(start===360?'6 AM–6 PM':'6 PM–6 AM (next day)'):'Off';}const ranges=[];let start=null;for(let m=0;m<=1440;m+=30){const active=m<1440&&onDuty(id,day*1440+m);if(active&&start===null)start=m;if(!active&&start!==null){const fmt=x=>String(Math.floor(x/60)%24).padStart(2,'0')+':'+String(x%60).padStart(2,'0');ranges.push(fmt(start)+'–'+fmt(m));start=null;}}return ranges.join(', ')||'Off';}
export function populationStats(minute){const counts={};let working=0;for(let id=0;id<POPULATION;id++){const o=occupation(id);counts[o.place]=(counts[o.place]||0)+1;if(onDuty(id,minute))working++;}return {total:POPULATION,working,off:POPULATION-working,counts};}
// Deterministic voluntary attendance, capped at 400 including one visitor seat.
export function congregation(minute,faithFor,city='KC'){if(!churchEvent(minute))return [];const day=Math.floor(minute/1440),out=[],offset=city==='STL'?KC_POPULATION:0,count=city==='STL'?STL_POPULATION:KC_POPULATION;for(let n=0;n<count&&out.length<399;n++){const id=offset+mod(n*7919+day*1777,count);if(!onDuty(id,minute)&&faithFor(id)>=60)out.push(id);}return out;}
export class PlayWallet{constructor(saved){this.balance=Number.isSafeInteger(saved?.balance)&&saved.balance>=0?saved.balance:100;this.receipts=Array.isArray(saved?.receipts)?saved.receipts.slice(-40):[];}buy(placeId,itemIndex,minute){const p=PLACES.find(p=>p.id===placeId),item=p?.items?.[itemIndex];if(!item||!isOpen(p,minute)||this.balance<item[1])return null;this.balance-=item[1];const receipt={place:p.name,item:item[0],price:item[1],minute,source:'SIM'};this.receipts.push(receipt);this.receipts=this.receipts.slice(-40);return receipt;}snapshot(){return {balance:this.balance,receipts:this.receipts.slice()};}}
export function eligibleUnit(service,minute,busy,city='KC'){return units.find(u=>u.service===service&&(u.city||'KC')===city&&onSafetyDuty(u.shift,minute)&&!busy.has(u.id))||null;}
