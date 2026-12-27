// Abstract fictional exposure mechanic; not a real-world respiratory model.
const clamp = n => Math.min(1, Math.max(0,n));
export function createAirState(activeValves=1) {
 return {toxicity:0,filterIntegrity:1,activeValves,isCrouching:false,isSprinting:false,cartridges:2};
}
export function stepAirExposure(state,dt,nearSanctuary=false) {
 dt=Math.max(0,Math.min(.25,dt));
 const pressure=.009+state.activeValves*.003;
 const effort=state.isCrouching?.62:state.isSprinting?1.5:1;
 const protection=.35+.65*(1-state.filterIntegrity);
 state.toxicity=clamp(state.toxicity+(nearSanctuary?-.05:pressure*effort*protection)*dt);
 state.filterIntegrity=clamp(state.filterIntegrity-(nearSanctuary?0:pressure*.42*effort)*dt);
 return state.toxicity;
}
export function replaceFilter(state) {
 if(state.cartridges<1 || state.filterIntegrity>.97) return false;
 state.cartridges--;state.filterIntegrity=1;state.toxicity=clamp(state.toxicity-.12);return true;
}
