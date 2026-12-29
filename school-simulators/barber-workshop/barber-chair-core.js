// Fictional indexed mannequin apparatus, not human hair or actual salon equipment.
// All dimensions and lengths are abstract model units; state is bounded integers.
export const COLS=12, ROWS=4, ZONES=['Front','Right','Back','Left','Crown'];
// Shared authored geometry units. Grade is a discrete fictional finish, not a real clipper setting.
export const TUFT_HEIGHTS=Object.freeze([0,.038,.088,.15]);
export const CUTTER_BOX_Y=-.02, CUTTER_BOX_HEIGHT=.03, RING_TUBE=.012;
export const CUTTER_FACE_OFFSET=-CUTTER_BOX_Y+CUTTER_BOX_HEIGHT/2;
export const RING_Y=RING_TUBE-CUTTER_FACE_OFFSET;
export function guardClearance(grade){
 if(!Number.isInteger(grade)||grade<1||grade>3)throw new RangeError('Invalid fictional finish grade');
 return TUFT_HEIGHTS[grade];
}
export const guardOriginOffset=grade=>guardClearance(grade)+CUTTER_FACE_OFFSET;
export const PRESETS=Object.freeze({contrast:[2,1,1,1,3],even:[2,2,2,2,2]});
export const zone=s=>s.crown?4:s.index;
export function initial(preset='contrast'){
  return {preset:Object.hasOwn(PRESETS,preset)?preset:'contrast',index:0,crown:false,height:0,row:0,
    position:0,cape:false,enabled:false,values:ZONES.map(()=>Array(ROWS*COLS).fill(3))};
}
const bounded=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export function latch(s){s.cape=true;return true;}
export function power(s,on){s.enabled=Boolean(on)&&s.cape;return s.enabled;}
export function indexChair(s,next){
 if(!bounded(next,0,3))return false;
 power(s,false);s.index=next;s.crown=false;return true;
}
export function liftChair(s,next){
 if(!bounded(next,0,4))return false;
 power(s,false);s.height=next;return true;
}
export function viewCrown(s,on){power(s,false);s.crown=Boolean(on);return true;}
export function selectRow(s,next){
 if(!bounded(next,0,ROWS-1))return false;
 power(s,false);s.row=next;return true;
}
// 1D path on a selected one of four 2D scalp bands. A midpoint intersection
// marks one patch, never an entire band. An over-limit jump is rejected,
// requiring explicit power-off reposition, not a hidden teleport/cut.
export function sweep(s,dest,grade){
 if(!bounded(dest,0,100)||!bounded(grade,1,3))return {changed:0,contact:false,rejected:true};
 const old=s.position,delta=Math.abs(dest-old);
 if(s.enabled&&delta>12)return {changed:0,contact:false,rejected:true};
 s.position=dest;
 if(!s.enabled||!s.cape||!delta)return {changed:0,contact:false,rejected:false};
 let changed=0,contact=false;
 const a=s.values[zone(s)];
 for(let c=0;c<COLS;c++){
   const x=(c+.5)*100/COLS;
   if(x>=Math.min(old,dest)&&x<=Math.max(old,dest)){
     contact=true;const k=s.row*COLS+c;
     if(a[k]>grade){a[k]=grade;changed++;}
   }
 }
 return {changed,contact,rejected:false};
}
export function summary(s,z=zone(s)){
 const target=PRESETS[s.preset][z];
 return s.values[z].reduce((a,n)=>{a[n===target?'match':n>target?'long':'short']++;return a;},{match:0,long:0,short:0,target});
}
export function totals(s){return s.values.reduce((a,_,i)=>{const b=summary(s,i);for(const k of ['match','long','short'])a[k]+=b[k];return a;},{match:0,long:0,short:0});}
export const liftOffset=s=>s.height*.12;
export const swivelAngle=s=>-s.index*Math.PI/2;
