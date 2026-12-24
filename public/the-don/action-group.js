// Deterministic fictional personnel registry. No real personnel, no geolocation, no military operational orders.
export const GROUP_SIZE=20000;
const given=['Amari','Avery','Briar','Cairo','Dara','Emery','Finley','Galen','Harper','Indigo','Jules','Kai','Lennox','Marlow','Nico','Oakley','Perry','Quinn','Ravi','Sage','Tali','Uma','Vale','Wren','Yara','Zuri','Ari','Beck','Cleo','Devon','Ellis','Frances','Gray','Haven','Ira','Jaden','Kiran','Lake','Mika','Noor'];
const familyA=['Amber','Ash','Bay','Birch','Blue','Bright','Clear','Copper','Dawn','Ember','Frost','Glen','Gold','Green','Harbor','Haven','Iron','Jade','Lake','Lark','Light','Maple','Moon','Moss','Oak'];
const familyB=[' Brook',' Crest',' Field',' Grove',' Hill',' Leaf',' Reed',' Ridge',' River',' Stone',' Vale',' View',' Wave',' Wind',' Wood',' Shore',' Fern',' Peak',' Star',' Spring'];
const specialties=['Relief escort','Machine defense','Scout support','Communications','Medical support','Engineering','Transport','Aerial support'];
const duty=['Patrol simulation','Relief readiness','Training','Maintenance','Rest rotation','Medical support'];
export function memberAt(index){
 if(!Number.isInteger(index)||index<0||index>=GROUP_SIZE)return null;
 const first=given[index%given.length],familyIndex=Math.floor(index/given.length);
 return {index,name:first+' '+familyA[familyIndex%familyA.length]+familyB[Math.floor(familyIndex/familyA.length)],tag:'BB-G-'+String(index+1).padStart(5,'0'),specialty:specialties[(index*17+Math.floor(index/40))%specialties.length],group:Math.floor(index/100)+1};
}
export function dutyAt(index,seconds){
 const m=memberAt(index);if(!m)return null;
 const phase=Math.floor(Math.max(0,Number.isFinite(seconds)?seconds:0)/12);
 return {...m,duty:duty[(index*7+Math.floor(index/13)+phase)%duty.length]};
}
export function rosterPage(page=0,query='',size=20,seconds=0){
 const q=String(query).trim().toLowerCase(),n=Math.max(1,Math.min(100,Math.floor(size)||20)),p=Math.max(0,Math.floor(page)||0);
 const matches=[];let total=0;
 for(let i=0;i<GROUP_SIZE;i++){const m=memberAt(i);if(q&&!(m.name+' '+m.tag+' '+m.specialty).toLowerCase().includes(q))continue;if(total>=p*n&&matches.length<n)matches.push(dutyAt(i,seconds));total++}
 return {total,page:p,size:n,matches};
}
export function activeGroup(seconds,limit=12){
 const n=Math.max(0,Math.min(36,Math.floor(limit)||0)),phase=Math.floor(Math.max(0,Number.isFinite(seconds)?seconds:0)/30);
 return Array.from({length:n},(_,i)=>dutyAt((phase*97+i*149)%GROUP_SIZE,seconds));
}
export function dutyTotals(seconds){const counts=Object.fromEntries(duty.map(x=>[x,0]));for(let i=0;i<GROUP_SIZE;i++)counts[dutyAt(i,seconds).duty]++;return counts}
