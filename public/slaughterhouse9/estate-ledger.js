export const homes=[
  {id:'row',name:'Lantern House',price:450,detail:'Garden bungalow  /  2 rooms',desc:'A brick hideaway with a reading nook and a porch facing the evening sun.',color:0xa05439},
  {id:'loft',name:'Copper Lofts',price:2000,detail:'Corner loft  /  2 floors',desc:'Two stories of tall windows, copper trim and a rooftop terrace above the avenue.',color:0x4b6070},
  {id:'villa',name:'The Overlook',price:3300,detail:'Hilltop villa  /  2 wings',desc:'Cream limestone, two glass bays and twin reflecting pools at the edge of town.',color:0xd3b795}
];
export const slots=[
  {id:'lamp',name:'Lantern Square',price:250,detail:'Street billboard  /  01',desc:'Place a local game campaign above the storefronts.'},
  {id:'air',name:'Rotor Heights',price:500,detail:'Skyline billboard  /  02',desc:'Choose a campaign for the rooftop sign over the hangar district.'}
];
export const offers=[...homes,...slots];
export const artwork=[
  ['Blueback Radio','HOWARD ON AIR','#f9b060','#2e1829'],
  ['Night Owl Diner','OPEN ALL NIGHT','#86f1d7','#12393f'],
  ['Hangar Eight','THE SKY IS OURS','#e8d5ff','#34225a']
];
export const key='sh9.estate.v1';
export const fmt=n=>n.toLocaleString('en-US');
// Wins are the sole credit source. Replays and revisits never mint credit.
export const rooms=[
  {id:'cedar',number:'101',name:'Cedar Room',price:250,wall:0x2b5147,linen:0x235044,view:'The garden floor, dressed in green and walnut.'},
  {id:'lantern',number:'202',name:'Lantern Suite',price:450,wall:0x773e37,linen:0x9e4331,view:'Warm mahogany and brass on the gallery floor.'},
  {id:'crown',number:'309',name:'Crown Suite',price:650,wall:0x233951,linen:0x294361,view:'A midnight blue retreat in the central tower.'}
];
export const roomKey='sh9.room-keys.v1';
export const saveKeys=[key,roomKey,'sh9.wins','sh9.restored'];
export function account(store){
  try{
    store??=localStorage;
    const wins=JSON.parse(store.getItem('sh9.wins')||'[]');
    const owned=JSON.parse(store.getItem(key)||'{}');
    if(!Array.isArray(wins)||typeof owned!=='object'||!owned||Array.isArray(owned))throw Error();
    const acts=new Set(wins.filter(n=>Number.isInteger(n)&&n>=1&&n<=9));
    let credits=acts.size*1000;
    const restored=store.getItem('sh9.restored')==='yes';
    if(restored)credits-=500;
    for(const [id,index] of Object.entries(owned)){
      const item=offers.find(q=>q.id===id);
      if(!item||!Number.isInteger(index)||index<0||index>=artwork.length)throw Error();
      credits-=item.price;
    }
    const keys=JSON.parse(store.getItem(roomKey)??'[]');
    if(!Array.isArray(keys)||new Set(keys).size!==keys.length)throw Error();
    for(const id of keys){
      const room=rooms.find(r=>r.id===id);
      if(!room)throw Error();
      credits-=room.price;
    }
    if(credits<0)throw Error();
    return {keys,complete:acts.size===9,owned,credits,count:acts.size,restored,open:acts.has(9)};
  }catch{return {error:true,keys:[],open:false,complete:false,owned:{},credits:0,count:0};}
}

export function availableCredits(){const saved=account();return saved.error?null:saved.credits;}


// All debits share the same cross-tab lock as the real estate office.
export function withAccountLock(fn){
  // Keep the critical section promise-based even on an immediate grant.
  // A synchronous storage error must also release the lock.
  const commit=()=>Promise.resolve().then(fn);
  return globalThis.navigator?.locks?.request?navigator.locks.request(key,commit):commit();
}
export async function buyRoom(id,store,stillHere=()=>true){
  return withAccountLock(()=>{
    const room=rooms.find(r=>r.id===id),state=account(store);
    if(!room||!state.complete||!stillHere())return 'locked';
    if(state.keys.includes(id))return 'owned';
    if(state.credits<room.price)return 'funds';
    (store??localStorage).setItem(roomKey,JSON.stringify([...state.keys,id]));
    if(!account(store).keys.includes(id))throw Error('Room key could not be saved');
    return 'bought';
  });
}
