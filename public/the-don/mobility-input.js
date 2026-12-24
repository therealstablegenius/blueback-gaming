// Standard-layout arcade controls. Commands are edges, not repeating held buttons.
// Neutral handshake prevents stale input after a hot plug, focus loss or device swap.
const clamp=n=>Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;
const axis=n=>{n=clamp(n);return Math.abs(n)<=.18?0:clamp((n-Math.sign(n)*.18)/.82)};
const held=(pad,i)=>!!(pad.buttons?.[i]?.pressed||pad.buttons?.[i]?.value>.5);
const empty=()=>({connected:false,lost:false,armed:false,x:0,y:0,power:0,edges:[]});
export class MobilityInput {
 constructor(){this.reset()}
 reset(){this.identity=null;this.armed=false;this.previous=[]}
 poll(pads){
  const pad=Array.from(pads||[]).find(p=>p?.connected&&p.mapping==='standard');
  if(!pad){const lost=this.identity!==null;this.reset();return {...empty(),lost}}
  const identity=String(pad.index)+':'+String(pad.id);
  const lost=this.identity!==null&&this.identity!==identity;
  if(identity!==this.identity){this.identity=identity;this.armed=false;this.previous=[]}
  const buttons=Array.from({length:16},(_,i)=>held(pad,i)),x=axis(pad.axes?.[0]),y=-axis(pad.axes?.[1]);
  if(!this.armed){
   if(!x&&!y&&!buttons.some(Boolean))this.armed=true;
   this.previous=buttons;
   return {...empty(),connected:true,lost,armed:this.armed};
  }
  const edges=buttons.flatMap((b,i)=>b&&!this.previous[i]?[i]:[]);
  this.previous=buttons;
  return {connected:true,lost,armed:true,x,y,power:Number(buttons[5])-Number(buttons[4]),edges};
 }
}
