// Pick only between approved introductions. Never send player or game state to a model.
type Provider={fetch:(req:Request)=>Promise<Response>};
export function hostSelector(provider:Provider,model:string){
 const cache=new Map<string,{until:number,pick:number}>();
 return async(game:string)=>{
  const cached=cache.get(game);
  if(cached&&cached.until>Date.now())return cached.pick;
  cache.set(game,{until:Date.now()+30000,pick:-1});
  try{
   const res=await provider.fetch(new Request('http://127.0.0.1:11434/api/generate',{
    method:'POST',signal:AbortSignal.timeout(1800),redirect:'error',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,stream:false,prompt:'Choose a welcome style for a '+game+' practice table. Return only 0 for concise or 1 for friendly.',options:{num_predict:4}})
   }));
   if(!res.ok)return -1;
   const answer=(await res.json() as {response:string}).response.trim();
   if(!/^[01]$/.test(answer))return -1;
   cache.set(game,{until:Date.now()+300000,pick:Number(answer)});
   return Number(answer);
  }catch{return -1}
 }
}
/**
 * Ezmerelda picks which of Howard's approved openings plays (Truth Ave intro). Ollama only returns an index:
 * no free text reaches a runner, and nothing about the player is sent. -1 = no model answered (client shuffles).
 */
export function openingSelector(provider:Provider,model:string){
 return async(count:number,mood:string)=>{
  try{
   const res=await provider.fetch(new Request('http://127.0.0.1:11434/api/generate',{
    method:'POST',signal:AbortSignal.timeout(1500),redirect:'error',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model,stream:false,prompt:'You are Ezmerelda, hostess of a dark Kansas City night. '+count+' sealed openings wait in Howard\'s ledger. The night feels '+mood+'. Return only one whole number from 0 to '+(count-1)+'.',options:{num_predict:4,temperature:1.1}})
   }));
   if(!res.ok)return -1;
   const answer=(await res.json() as {response:string}).response.trim();
   if(!/^\d{1,3}$/.test(answer)||Number(answer)>=count)return -1;
   return Number(answer);
  }catch{return -1}
 }
}
