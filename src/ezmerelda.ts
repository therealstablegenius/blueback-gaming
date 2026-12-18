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
