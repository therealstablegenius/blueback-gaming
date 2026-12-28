// Standard-layout arcade controls. Commands are edges, not repeating held buttons.
// Neutral handshake prevents stale input after a hot plug, focus loss or device swap.
const clamp=n=>Number.isFinite(n)?Math.max(-1,Math.min(1,n)):0;
const axis=n=>{n=clamp(n);return Math.abs(n)<=.18?0:clamp((n-Math.sign(n)*.18)/.82)};
const held=(pad,i)=>!!(pad.buttons?.[i]?.pressed||pad.buttons?.[i]?.value>.5);
const standard=p=>!!(p?.connected&&p.mapping==='standard');
const identityOf=pad=>String(pad.index)+':'+String(pad.id);
const empty=()=>({connected:false,lost:false,armed:false,x:0,y:0,power:0,edges:[]});
export class MobilityInput {
 constructor(){this.reset()}
 reset(){this.identity=null;this.requireNeutral()}
 // Preserve the connected identity so disconnects remain observable while
 // a resumed course is waiting for fresh, deliberate controller input.
 requireNeutral(){this.armed=false;this.previous=[]}
 poll(pads){
  const available=Array.from(pads||[]);
  // A newly connected controller can occupy a lower slot. Keep the current
  // driver's identity while it is still connected; never steal its controls
  // or pause a course solely because the browser reordered the slots.
  const pad=(this.identity!==null&&available.find(p=>standard(p)&&identityOf(p)===this.identity))||available.find(standard);
  if(!pad){const lost=this.identity!==null;this.reset();return {...empty(),lost}}
  const identity=identityOf(pad);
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
  return {connected:true,lost,armed:true,x,y,power:Number(buttons[5])-Number(buttons[4]),edges,buttons};
 }
}

// Track physical keys and pointer IDs independently. Clearing motion during a
// pause/focus loss must not let OS key-repeat resurrect the previous controls.
const MOTION_KEYS=Object.freeze({KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Equal:'more',NumpadAdd:'more',Minus:'less',NumpadSubtract:'less',Space:'aux'});
const MOTIONS=new Set(Object.values(MOTION_KEYS));
export class MobilityMotion {
 constructor(){this.keys=new Set();this.pointers=new Map()}
 clear(){this.keys.clear();this.pointers.clear()}
 keydown(code,repeat=false,playing=true){
  if(!Object.hasOwn(MOTION_KEYS,code))return false;
  if(playing&&!repeat)this.keys.add(code);
  return true;
 }
 keyup(code){this.keys.delete(code)}
 pointerdown(id,motion,playing=true){if(playing&&MOTIONS.has(motion))this.pointers.set(id,motion)}
 pointerup(id){this.pointers.delete(id)}
 has(motion){
  for(const code of this.keys)if(MOTION_KEYS[code]===motion)return true;
  for(const value of this.pointers.values())if(value===motion)return true;
  return false;
 }
}

// Menu movement is a single command. Check the current button snapshot as
// well as fresh edges, so staggered opposing presses cannot become a move
// or fall through to A. A fresh unopposed vertical edge still takes priority
// over horizontal motion; held directions themselves never repeat.
export function menuDirection(edges,buttons){
 const pressed=i=>buttons?!!buttons[i]:edges.includes(i);
 const verticalConflict=pressed(12)&&pressed(13),horizontalConflict=pressed(14)&&pressed(15);
 const up=edges.includes(12),down=edges.includes(13),left=edges.includes(14),right=edges.includes(15);
 if(!verticalConflict&&up!==down)return up?'up':'down';
 if(!horizontalConflict&&left!==right)return left?'left':'right';
 return verticalConflict||horizontalConflict||up||down||left||right?'cancel':null;
}
