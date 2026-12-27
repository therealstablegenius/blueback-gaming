// Virtual service model; texture coefficients are illustrative graphics parameters, not clinical hair measurements.
// v2 adds the shop day around the chair work: a client queue with
// consultations to actually read, per-zone quality grades, reputation that
// persists across days, and shop economics — chair rent and supplies — in
// fictional play money. The chair workflow itself is unchanged: consent,
// sanitation, wash, section, exact tools, all zones.
export const TEXTURES={straight:{label:'Straight / fine',shrinkage:1},wavy:{label:'Wavy',shrinkage:1.12},curly:{label:'Curly',shrinkage:1.28},coily:{label:'Coily / tight curl',shrinkage:1.45}};
export const CUTS={mid_fade:[0,3,6,13,1],low_taper:[3,6,13,13,1],buzz_lineup:[6,6,6,6,1],scissor_crop:[6,13,13,13,1],beard_fade:[0,3,6,6,0]};
export const ZONES=['Temple','Low sides','Nape','Crown','Beard / outline'];
export const TOOLS={detail:0,g1:3,g2:6,g4:13,trimmer:1,scissors:13};
export function barberStart(texture='coily',cut='mid_fade',skin='deep'){return{texture,cut,skin,station:'chair',clean:false,consent:false,wet:false,foam:false,conditioned:false,washed:false,sectioned:false,product:'none',hair:[20,20,20,20,20],passes:0,failures:0,finished:false}}
export function barberAction(s,action,arg){const fail=note=>{s.failures++;return {ok:false,note}},ok=note=>({ok:true,note});
 if(action==='sanitize'){s.clean=true;return ok('Virtual sanitation checklist verified. Follow actual product labels and local requirements.')}
 if(action==='consent'){s.consent=true;return ok('Client request and simulated consent confirmed.')}
 if(!s.consent||!s.clean)return fail('Confirm consent and sanitation first.');
 if(action==='station'){if(!['chair','bowl'].includes(arg))return fail('Unknown station.');s.station=arg;return ok('Station changed.')}
 if(action==='wet'&&s.station==='bowl'){s.wet=true;s.washed=false;return ok('Virtual wetting pass.')}
 if(action==='shampoo'&&s.station==='bowl'&&s.wet){s.foam=true;s.washed=false;s.product='shampoo';return ok('Virtual lather applied.')}
 if(action==='rinse'&&s.station==='bowl'&&s.foam){s.foam=false;s.washed=true;return ok('Virtual rinse complete.')}
 if(action==='conditioner'&&s.station==='bowl'&&s.washed){s.foam=true;s.conditioned=true;s.product='conditioner';s.washed=false;return ok('Virtual conditioner applied; rinse before proceeding.')}
 if(action==='section'&&s.station==='chair'&&s.washed&&!s.foam){s.sectioned=true;return ok('Virtual comb and section complete.')}
 if(action==='cut'&&s.station==='chair'&&s.sectioned&&!s.foam){const {zone,tool}=arg??{},target=CUTS[s.cut]?.[zone],height=TOOLS[tool];if(!Number.isInteger(zone)||zone<0||zone>=5||height===undefined)return fail('Select a zone and a valid tool.');if(height!==target)return fail('Tool does not match the requested virtual service zone.');s.hair[zone]=Math.min(s.hair[zone],height);s.passes++;return ok('Matching virtual pass recorded.')}
 if(action==='finish'&&s.station==='chair'&&s.washed&&s.hair.every((x,i)=>x===CUTS[s.cut][i])){s.product='finish';s.finished=true;return ok('Virtual service complete.')}
 return fail('Complete the previous workflow stage in the correct station.')}
export const barberScore=s=>s.hair.filter((x,i)=>x===CUTS[s.cut][i]).length;

// ---------------------------------------------------------------------------
// v2 — the shop day. Clients are fictional regulars and walk-ins, each with
// a stated request and an unstated one: the consultation is reading both.
// A client who asked for "a tidy-up" and is shown a skin fade teaches the
// day's most expensive lesson — the chair grade can be perfect and the
// service still wrong. Grades combine zone accuracy, consultation match,
// workflow discipline (failures) and time. Reputation compounds across days:
// regulars return when served well, and a shop lives on its regulars.
// All prices are fictional play-money cents.
// ---------------------------------------------------------------------------
const crng=seed=>{let x=seed>>>0||1;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)};
export const CLIENTS=Object.freeze([
 {id:'marcus',name:'Marcus (regular)',texture:'coily',says:'The usual — mid fade, keep the top.',wants:'mid_fade',tells:'He has said “the usual” for two fictional years. The usual is a mid fade.',patience:5,tip:800},
 {id:'devon',name:'Devon (walk-in)',texture:'wavy',says:'Just a tidy-up, nothing drastic.',wants:'low_taper',tells:'He keeps touching the sides, not the top — he means the edges and a gentle taper, not length off.',patience:3,tip:500},
 {id:'andre',name:'Andre (regular)',texture:'curly',says:'Buzz it down and line it up — I have a wedding Saturday.',wants:'buzz_lineup',tells:'The wedding is the detail that matters: the line-up has to be crisp, and there is no Friday fix if it is not.',patience:4,tip:1200},
 {id:'sam',name:'Sam (walk-in)',texture:'straight',says:'Scissor cut. No clippers on top — last shop took it too short.',wants:'scissor_crop',tells:'His real request is trust: he is watching whether you heard “no clippers on top.”',patience:3,tip:600},
 {id:'ellis',name:'Ellis (regular)',texture:'coily',says:'Beard work mainly, fade it into the sides.',wants:'beard_fade',tells:'The beard is the service; the sides exist to serve it.',patience:4,tip:700},
 {id:'jr',name:'Junior (walk-in, first visit)',texture:'curly',says:'Something fresh — surprise me.',wants:'mid_fade',tells:'“Surprise me” from a first-timer means “read my hair, not my words”: his curl pattern carries a mid fade well, and he will judge the shop on this chair.',patience:4,tip:900}
]);
export const PRICES=Object.freeze({mid_fade:3200,low_taper:2800,buzz_lineup:3000,scissor_crop:3600,beard_fade:2400});
export const DAY_COSTS=Object.freeze({chairRent:6500,suppliesPerClient:350,laundry:900});
export class ShopDay{
 constructor({day=1,seed=5,reputation=50,cash=20000}={}){
  this.day=day;this.reputation=reputation;this.cash=cash;this.rng=crng(seed*100+day);
  const pool=[...CLIENTS].sort(()=>this.rng()-.5);
  this.queue=pool.slice(0,4+(day%3)); // 4–6 clients
  this.served=[];this.walkouts=0;this.minutes=0;
 }
 get current(){return this.queue[0]||null}
 // The consultation: the learner states what they believe the client wants
 // before touching a tool. Reading the `tells` is the skill being trained.
 consult(clientId,believedCut){
  const c=this.current;if(!c||c.id!==clientId)return{ok:false,note:'That client is not in the chair.'};
  const matched=believedCut===c.wants;
  c.consulted=true;c.matched=matched;
  return {ok:true,matched,note:matched?'Consultation read correctly — the service is the one he came for.':'Consultation missed: you are about to perform a different service than the one he came for. The chair grade will not save it.'};
 }
 serve(serviceState,{minutes=35}={}){
  const c=this.current;if(!c)return{ok:false,note:'The queue is empty.'};
  if(!c.consulted)return{ok:false,note:'Consult first — the chair is not a guessing game.'};
  this.queue.shift();this.minutes+=minutes;
  const zones=barberScore(serviceState),finished=!!serviceState.finished;
  const workflowPenalty=Math.min(30,serviceState.failures*6);
  const consultPart=c.matched?30:0,zonePart=zones*8,finishPart=finished?22:0;
  const grade=Math.max(0,Math.min(100,consultPart+zonePart+finishPart-workflowPenalty));
  const price=finished?PRICES[c.wants]||2800:0;
  const tip=finished&&grade>=85?c.tip:finished&&grade>=60?Math.round(c.tip/2):0;
  const repDelta=grade>=85?4:grade>=60?1:grade>=35?-3:-6;
  this.reputation=Math.max(0,Math.min(100,this.reputation+repDelta));
  this.cash+=price+tip-DAY_COSTS.suppliesPerClient;
  const record={client:c.id,grade,zones,finished,matched:c.matched,price,tip,repDelta,minutes};
  this.served.push(record);
  if(!finished)this.walkouts++;
  return {ok:true,...record};
 }
 skip(){
  const c=this.current;if(!c)return null;this.queue.shift();this.walkouts++;this.reputation=Math.max(0,this.reputation-2);
  return {client:c.id,note:'Turned away. The queue remembers, and so does the street.'};
 }
 closeDay(){
  this.cash-=DAY_COSTS.chairRent+DAY_COSTS.laundry;
  const avg=this.served.length?Math.round(this.served.reduce((a,s)=>a+s.grade,0)/this.served.length):0;
  const regularsKept=this.served.filter(s=>s.finished&&s.grade>=60).length;
  return {schema:'blueback-barber-day-2',educationalOnly:true,day:this.day,served:this.served.length,walkouts:this.walkouts,avgGrade:avg,regularsKept,reputation:this.reputation,cash:this.cash,minutes:this.minutes,
   band:avg>=85&&this.walkouts===0?'chair-master':avg>=70?'steady-chair':avg>=50?'building':'tough-day',
   note:'Fictional shop day. Prices, rent and tips are play money; grades describe simulated services only and certify no real barbering skill.'};
 }
 nextDay(){return new ShopDay({day:this.day+1,seed:5,reputation:this.reputation,cash:this.cash})}
}
