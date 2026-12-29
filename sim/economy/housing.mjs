// #230 offline fictional housing; no real land, permits, valuations, tenancies or money.
import { WORKER_IDS, JOBS } from './workforce.mjs';
export const HOUSING_COMMANDS=Object.freeze(['openHousingDay','requestHousing','withdrawHousing','leaseHousing','capitalizeHousing','developHousing']);
export const HOUSING_RULES=Object.freeze({
  days:365, affordabilityPercent:30, capitalization:600, developmentCost:400, maxDevelopments:2,
  types:Object.freeze({
    affordable:Object.freeze({rent:40,baseValue:800}),
    market:Object.freeze({rent:70,baseValue:1200})
  })
});
const R=HOUSING_RULES, OP='housing:operator', TYPES=Object.keys(R.types);
const int=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const exact=(o,ks)=>Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const existing=()=>[{id:'fixture-home-a',type:'affordable'},{id:'fixture-home-m',type:'market'}];
const developed=n=>({id:'fixture-home-a'+n,type:'affordable'});
export function initialHousing(){
  return {day:0,capitalized:false,developmentCount:0,rentCollected:0,
    rentByWorker:Object.fromEntries(WORKER_IDS.map(id=>[id,0])),
    leaseCountByWorker:Object.fromEntries(WORKER_IDS.map(id=>[id,0])), requests:{}, stays:{}};
}
const units=h=>[...existing(),...Array.from({length:h.developmentCount},(_,i)=>developed(i+1))];
const projectedWage=(w,id)=>w.workers[id].job===null?0:JOBS[w.workers[id].job].wage;
function affordability(rent,wage){
  // Exact integer comparison, no rounding-based admission and no actual income claim.
  return {projectedShiftWage:wage,rent,affordable:wage>0&&rent*100<=wage*R.affordabilityPercent,
    noProjectedIncome:wage===0,rentSharePercent:wage===0?null:rent*100/wage};
}
export function normalizeHousingCommand(c){
  const fields=c.kind==='openHousingDay'?['day']:c.kind==='requestHousing'?['workerId','type']:
    ['withdrawHousing','leaseHousing'].includes(c.kind)?['workerId']:[];
  if(!exact(c,['id','kind',...fields]) ||
    (fields.includes('day')&&(!int(c.day,R.days)||c.day===0)) ||
    (fields.includes('workerId')&&!WORKER_IDS.includes(c.workerId)) ||
    (fields.includes('type')&&!TYPES.includes(c.type))) throw new TypeError('Invalid fictional housing command');
  return {id:c.id,kind:c.kind,...Object.fromEntries(fields.map(k=>[k,c[k]]))};
}
export function projectHousing(h,w,balances){
  const inventory=units(h).map(u=>({...u,occupant:Object.keys(h.stays).find(id=>h.stays[id].unitId===u.id)??null}));
  const byType=Object.fromEntries(TYPES.map(type=>{
    const stock=inventory.filter(u=>u.type===type), demand=Object.values(h.requests).filter(r=>r===type).length;
    const occupied=stock.filter(u=>u.occupant!==null).length, vacant=stock.length-occupied;
    // Toy scenario valuation, not a real property price or a balance-sheet asset.
    const estimatedUnitValue=R.types[type].baseValue + 25*Math.max(0,demand-stock.length);
    return [type,{stock:stock.length,demand,occupied,vacant,unfilledDemand:demand-occupied,
      rent:R.types[type].rent,estimatedUnitValue}];
  }));
  return {...h,inventory,byType,operatorBalance:balances[OP]??0,
    capitalReceived:h.capitalized?R.capitalization:0,developmentSpent:h.developmentCount*R.developmentCost,
    totalStays:Object.values(h.leaseCountByWorker).reduce((a,b)=>a+b,0),
    currentBurdenedStays:Object.values(h.stays).filter(s=>!s.affordable).length,
    affordabilityByWorker:Object.fromEntries(WORKER_IDS.map(id=>[id,Object.fromEntries(TYPES.map(type=>
      [type,affordability(R.types[type].rent,projectedWage(w,id))]))])),
    fictional:true};
}
export function assertHousing(h,w,balances){
  const inventory=units(h), used=new Set();
  const wageCandidates=[0,...Object.values(JOBS).map(j=>j.wage)];
  if(!int(h.day,R.days)||typeof h.capitalized!=='boolean'||!int(h.developmentCount,R.maxDevelopments)||
    !int(h.rentCollected)||!exact(h.rentByWorker,WORKER_IDS)||!exact(h.leaseCountByWorker,WORKER_IDS)||
    (h.day===0&&(Object.keys(h.requests).length||Object.keys(h.stays).length||h.rentCollected))||
    Object.keys(h.requests).some(id=>!WORKER_IDS.includes(id)||!TYPES.includes(h.requests[id]))||
    Object.keys(h.stays).some(id=>!WORKER_IDS.includes(id))) throw new Error('Housing identity or calendar invariant violated');
  let total=0;
  for(const id of WORKER_IDS){
    const n=h.leaseCountByWorker[id], paid=h.rentByWorker[id], stay=h.stays[id];
    // Cumulative payments equal a mix of fixed 40/70-credit-hundredth stays.
    if(!int(n,h.day)||!int(paid)||paid<40*n||paid>70*n||(paid-40*n)%30!==0||
      paid>w.workers[id].wagesEarned) throw new Error('Housing payment or stay invariant violated');
    if(stay){
      const unit=inventory.find(u=>u.id===stay.unitId);
      if(!unit||used.has(unit.id)||unit.type!==stay.type||h.requests[id]!==unit.type||!n||paid<stay.rent||
        stay.day!==h.day||!wageCandidates.includes(stay.projectedShiftWage)||
        Object.entries(affordability(R.types[unit.type].rent,stay.projectedShiftWage)).some(([k,v])=>stay[k]!==v))
        throw new Error('Housing occupancy or affordability invariant violated');
      used.add(unit.id);
    }
    total+=paid;
  }
  if(total!==h.rentCollected||(balances[OP]??0)!==(h.capitalized?R.capitalization:0)+total-h.developmentCount*R.developmentCost||
    Object.keys(balances).some(k=>k.startsWith('housing:')&&k!==OP))
    throw new Error('Housing operator reconciliation invariant violated');
}
export function applyHousingCommand(s,c,{transfer}){
  const h=s.housing, deny=error=>({error,event:null}), id=c.workerId;
  const pay=(from,to,amount,purpose)=>{
    if(!Object.hasOwn(s.balances,to)) s.balances[to]=0;
    transfer(from,to,amount,purpose);
  };
  let detail={};
  switch(c.kind){
    case 'openHousingDay':
      if(c.day!==h.day+1) return deny('HOUSING_DAY_NOT_NEXT');
      h.day=c.day;h.requests={};h.stays={};break;
    case 'capitalizeHousing':
      if(h.capitalized) return deny('HOUSING_ALREADY_CAPITALIZED');
      if(s.balances.manufacturer<R.capitalization) return deny('INSUFFICIENT_PLAY_CREDITS');
      pay('manufacturer',OP,R.capitalization,'fictional_housing_capital');h.capitalized=true;
      detail={capital:R.capitalization};break;
    case 'developHousing':
      if(h.developmentCount>=R.maxDevelopments) return deny('DEVELOPMENT_LIMIT');
      if((s.balances[OP]??0)<R.developmentCost) return deny('INSUFFICIENT_PLAY_CREDITS');
      pay(OP,'supplier',R.developmentCost,'fictional_housing_development');
      h.developmentCount++; detail={unit:developed(h.developmentCount),cost:R.developmentCost};break;
    default:
      if(!h.day) return deny('HOUSING_DAY_NOT_OPEN');
      if(h.stays[id]) return deny('ALREADY_HOUSED_TODAY');
      if(c.kind==='requestHousing'){
        if(Object.hasOwn(h.requests,id)) return deny('HOUSING_REQUEST_PENDING');
        h.requests[id]=c.type;detail={workerId:id,type:c.type};break;
      }
      if(!Object.hasOwn(h.requests,id)) return deny('NO_HOUSING_REQUEST');
      if(c.kind==='withdrawHousing'){
        detail={workerId:id,type:h.requests[id]};delete h.requests[id];break;
      }
      if(c.kind!=='leaseHousing') throw new Error('Unexpected housing command');
      const type=h.requests[id], occupied=new Set(Object.values(h.stays).map(r=>r.unitId));
      const unit=units(h).find(u=>u.type===type&&!occupied.has(u.id));
      if(!unit) return deny('NO_HOUSING_VACANCY');
      const quote=affordability(R.types[type].rent,projectedWage(s.workforce,id)), account='labor:'+id;
      if((s.balances[account]??0)<quote.rent) return deny('INSUFFICIENT_PLAY_CREDITS');
      // One explicit prepaid fictional stay; no automatic renewal, debt or eviction.
      pay(account,OP,quote.rent,'fictional_rent');
      h.rentByWorker[id]+=quote.rent;h.rentCollected+=quote.rent;h.leaseCountByWorker[id]++;
      h.stays[id]={day:h.day,unitId:unit.id,type,...quote};
      detail={workerId:id,...h.stays[id]};
  }
  return {error:null,event:{fictional:true,kind:c.kind,day:h.day,...detail}};
}
