// Fictional escape challenge only; deliberately does not model surgery.
// A future adapter may supply an authorized Blueback MedSim room mesh.
// The game owns the story state; medical simulation content is not invoked.
export const createEscape=()=>({active:false,progress:0,cooldown:0,remaining:16,escaped:false});
export function startEscape(state){state.active=true;state.progress=0;state.remaining=16;state.cooldown=0;state.escaped=false;return state;}
export function tickEscape(state,dt){if(!state.active)return;state.cooldown=Math.max(0,state.cooldown-dt);state.remaining=Math.max(0,state.remaining-dt);}
export function pressEscape(state){if(!state.active||state.cooldown>0||state.remaining<=0)return false;state.cooldown=.45;state.progress++;if(state.progress>=4){state.active=false;state.escaped=true;}return true;}
