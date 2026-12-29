// Scoped workshop gesture ownership. Authored cancellation radius in CSS pixels.
// No simulation mutation on down; only an unchanged action on matching up.
export const TAP_SLOP=12;
export function stationPress(){
 let held=null;
 const cancel=id=>{if(held&&(id===undefined||id===held.pointerId)){held=null;return true}return false};
 const within=(e,h)=>Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<=TAP_SLOP;
 return {
  get owner(){return held?.pointerId??null},
  down(e,station,intent){
   if(held||e.isPrimary!==true||e.button!==0||!Number.isFinite(e.pointerId)||!station||intent==null||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return false;
   held={pointerId:e.pointerId,x:e.clientX,y:e.clientY,station,intent};return true;
  },
  move(e){if(!held||e.pointerId!==held.pointerId)return false;if(!within(e,held)){held=null;return true}return false},
  up(e,station,intent){
   if(!held||e.pointerId!==held.pointerId)return null;
   const h=held;held=null;
   return e.isPrimary===true&&e.button===0&&within(e,h)&&station===h.station&&intent===h.intent?h.station:null;
  },
  cancel
 };
}
