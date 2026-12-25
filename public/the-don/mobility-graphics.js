// Track availability of one existing WebGL context; never allocate a replacement
// context or restart a vehicle course when the browser interrupts graphics.
export function watchMobilityGraphics(canvas,getContext,onChange=()=>{}){
 let phase='ready';
 const transition=next=>{if(phase!==next){phase=next;onChange(next)}};
 const lose=event=>{
  event?.preventDefault(); // Request browser restoration (Three.js owns the context).
  if(phase!=='closed')transition('lost');
 };
 const restore=()=>{
  if(phase==='lost'&&!getContext().isContextLost())transition('ready');
 };
 canvas.addEventListener('webglcontextlost',lose);
 canvas.addEventListener('webglcontextrestored',restore);
 return {
  ready(){
   if(phase==='closed')return false;
   // The GL flag can become true before the DOM event is delivered.
   if(getContext().isContextLost())lose();
   return phase==='ready';
  },
  close(){
   if(phase==='closed')return;
   phase='closed';
   canvas.removeEventListener('webglcontextlost',lose);
   canvas.removeEventListener('webglcontextrestored',restore);
  }
 };
}
// Pause only an active course. Preserve its checkpoint, score, clock,
// equipment reserve and prior user pause; discard all latched inputs.
export function suspendMobilityForGraphics(state,motion,pad){
 motion.clear();pad.reset();
 if(state?.status==='playing')state.status='paused';
}
