// Fictional inspection cart, SI metres/radians. Indexed static poses, not a vehicle or aircraft maintenance model.
export const N=24, STEP=2*Math.PI/N, R=9.5, TARGET_R=7.7, WHEEL_R=.18, HALF_TRACK=.37, EMITTER=.32;
export const MIN_H=.75, MAX_H=2.5, DH=.25, MAX_LEVEL=(MAX_H-MIN_H)/DH;
export const STATIONS=Object.freeze([
  {index:0,height:.75,name:'A · nose-side board',present:true},
  {index:6,height:2.25,name:'B · right-side board',present:true},
  {index:12,height:1.5,name:'C · tail-side board',present:false},
  {index:18,height:1,name:'D · left-side board',present:true}
].map(Object.freeze));
const wrap=(v,n)=>((v%n)+n)%n;
export function initial(){return {index:0,level:0,inner:0,outer:0,bias:false,result:null,records:{}}}
export function pose(s){const a=s.index*STEP;return {angle:a,x:R*Math.sin(a),z:R*Math.cos(a),yaw:Math.PI/2+a,height:MIN_H+s.level*DH,inner:s.inner,outer:s.outer}}
export function target(st){const a=st.index*STEP;return {x:TARGET_R*Math.sin(a),y:st.height,z:TARGET_R*Math.cos(a)}}
export function emitter(s){const p=pose(s);return {x:(R-EMITTER)*Math.sin(p.angle),y:p.height,z:(R-EMITTER)*Math.cos(p.angle)}}
export function capture(s){
  const st=STATIONS.find(t=>t.index===s.index);
  if(!st)return {kind:'unaligned',message:'Park at a marked board station.'};
  if(Math.abs(pose(s).height-st.height)>1e-9)return {kind:'height',message:'Align the emitter with the board center.'};
  if(!st.present)return {kind:'missing',station:st.index,message:'Board missing: no reading.'};
  const a=emitter(s),b=target(st),truth=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  return {kind:'measured',station:st.index,truth,reading:truth+(s.bias ? .25 : 0),bias:s.bias};
}
export function step(s,action){
  if(action==='reset')return initial();
  if(action==='cw'||action==='ccw'){
    const d=action==='cw'?1:-1;
    return {...s,index:wrap(s.index+d,N),inner:wrap(s.inner+d*STEP*(R-HALF_TRACK)/WHEEL_R,2*Math.PI),outer:wrap(s.outer+d*STEP*(R+HALF_TRACK)/WHEEL_R,2*Math.PI),result:null};
  }
  if(action==='raise'||action==='lower')return {...s,level:Math.max(0,Math.min(MAX_LEVEL,s.level+(action==='raise'?1:-1))),result:null};
  if(action==='fault')return {...s,bias:!s.bias,result:null};
  if(action==='capture'){
    const result=capture(s),key=result.station===undefined?null:String(result.station)+(s.bias?':biased':':nominal');
    return {...s,result,records:key===null?s.records:{...s.records,[key]:result}};
  }
  return s;
}
