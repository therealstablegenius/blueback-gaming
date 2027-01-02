// #230: fictional utility capacity, actual municipal/network operations deliberately excluded.
// Integer toy units: electricity tokens, water/wastewater volume tokens, waste load tokens.
export const UTILITY_COMMAND = 'runUtilityDay';
export const UTILITY_LIMITS = Object.freeze({
  days:365, demand:100, power:12, water:10, sewage:10, sanitation:8,
  baseSanitation:2, paidSanitationUnitCost:5
});
const L = UTILITY_LIMITS;
const int = (n,max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=0 && n<=max;
const fields=['day','powerDemand','waterDemand','wasteGenerated','powerCapacity','waterCapacity','sewageCapacity','sanitationCapacity'];
const totalsKeys=['powerDemand','powerServed','pumpPower','waterDemand','waterServed','sewageTreated','wasteGenerated','wasteCollected','paidSanitationUnits'];
export function initialUtilities() {
  return {day:0,sewageBacklog:0,wasteBacklog:0,sanitationOperatingSpent:0,
    totals:Object.fromEntries(totalsKeys.map(k=>[k,0]))};
}
// Called only after the pilot validates a plain command and a world-scoped, bounded ID.
export function normalizeUtilityCommand(input) {
  const keys=['id','kind',...fields];
  if(Object.keys(input).length!==keys.length || !keys.every(k=>Object.hasOwn(input,k))
    || !int(input.day,L.days) || input.day===0
    || !['powerDemand','waterDemand','wasteGenerated'].every(k=>int(input[k],L.demand))
    || !['power','water','sewage','sanitation'].every(k=>int(input[k+'Capacity'],L[k]))) {
    throw new TypeError('Invalid fictional utility day');
  }
  return {id:input.id,kind:input.kind,...Object.fromEntries(fields.map(k=>[k,input[k]]))};
}
export function assertUtilities(u) {
  const t=u.totals;
  if(!int(u.day,L.days)||![u.sewageBacklog,u.wasteBacklog,u.sanitationOperatingSpent].every(n=>int(n))
    || !totalsKeys.every(k=>int(t[k]))
    || t.powerServed>t.powerDemand || t.waterServed>t.waterDemand
    || t.powerServed+t.pumpPower>u.day*L.power
    || t.pumpPower!==t.waterServed || t.waterServed>u.day*L.water
    || t.sewageTreated>u.day*L.sewage || t.sewageTreated+u.sewageBacklog!==t.waterServed
    || t.wasteCollected+u.wasteBacklog!==t.wasteGenerated
    || t.wasteCollected>u.day*L.sanitation || t.paidSanitationUnits>t.wasteCollected
    || t.paidSanitationUnits>u.day*(L.sanitation-L.baseSanitation)
    || t.wasteCollected-t.paidSanitationUnits>u.day*L.baseSanitation
    || u.sanitationOperatingSpent!==t.paidSanitationUnits*L.paidSanitationUnitCost
    || [t.powerDemand,t.waterDemand,t.wasteGenerated].some(n=>n>u.day*L.demand)) {
    throw new Error('Fictional utility flow invariant violated');
  }
}
// Called on a tentative EconomyPilot state. Only sequential days are committed.
// Direct electricity demand gets priority; one remaining power token pumps one water token.
// All delivered water becomes wastewater; existing sewage can drain by gravity without power.
// Waste and untreated wastewater are conserved backlogs, not discarded on a shortage.
export function applyUtilityCommand(s,c,{transfer}) {
  const u=s.utilities, t=u.totals;
  if(c.day!==u.day+1) return {error:'UTILITY_DAY_NOT_NEXT',event:null};
  const directPower=Math.min(c.powerDemand,c.powerCapacity);
  const water=Math.min(c.waterDemand,c.waterCapacity,c.powerCapacity-directPower);
  const sewageBefore=u.sewageBacklog, wasteBefore=u.wasteBacklog;
  const sewageAvailable=sewageBefore+water, wasteAvailable=wasteBefore+c.wasteGenerated;
  const sewageTreated=Math.min(sewageAvailable,c.sewageCapacity);
  const baseCollected=Math.min(wasteAvailable,c.sanitationCapacity,L.baseSanitation);
  const remainingSlots=Math.max(0,c.sanitationCapacity-baseCollected);
  // Department appropriations already posted via spendSanitation; this is an actual
  // separate operating expense to the existing fictional supplier, not fresh credits.
  const paidUnits=Math.min(wasteAvailable-baseCollected,remainingSlots,
    Math.floor(s.balances.sanitation/L.paidSanitationUnitCost));
  const expense=paidUnits*L.paidSanitationUnitCost;
  if(expense) transfer('sanitation','supplier',expense,'fictional_sanitation_operation');
  const wasteCollected=baseCollected+paidUnits;
  u.day=c.day; u.sewageBacklog=sewageAvailable-sewageTreated; u.wasteBacklog=wasteAvailable-wasteCollected;
  u.sanitationOperatingSpent+=expense;
  const delta={powerDemand:c.powerDemand,powerServed:directPower,pumpPower:water,
    waterDemand:c.waterDemand,waterServed:water,sewageTreated,wasteGenerated:c.wasteGenerated,
    wasteCollected,paidSanitationUnits:paidUnits};
  for(const k of totalsKeys) t[k]+=delta[k];
  return {error:null,event:{
    day:c.day,fictional:true,
    power:{capacity:c.powerCapacity,demand:c.powerDemand,served:directPower,pumpPower:water,
      unmet:c.powerDemand-directPower,unused:c.powerCapacity-directPower-water},
    water:{capacity:c.waterCapacity,demand:c.waterDemand,served:water,unmet:c.waterDemand-water},
    sewage:{capacity:c.sewageCapacity,backlogBefore:sewageBefore,inflow:water,treated:sewageTreated,backlogAfter:u.sewageBacklog},
    sanitation:{capacity:c.sanitationCapacity,backlogBefore:wasteBefore,generated:c.wasteGenerated,
      baseCollected,paidUnits,collected:wasteCollected,backlogAfter:u.wasteBacklog,operatingExpense:expense}
  }};
}
