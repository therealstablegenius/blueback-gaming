// Original educational rotor-kinematics model; no aerodynamic or OEM claims.
function makeRotorMechanics(){
  const TAU=2*Math.PI, DT=1/120, RATE=.8, MAX_STEPS=12, PITCH=12*Math.PI/180, HARMONIC=6*Math.PI/180, HUB=2.4, RING=.65;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), wrap=v=>((v%TAU)+TAU)%TAU;
  const norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function createState(){return {collective:.5,x:0,z:0,phaseBase:0,ticks:0,remainder:0,playing:false,droppedSeconds:0}}
  function phase(s){return wrap(s.phaseBase+s.ticks*DT*RATE)}
  function setControls(s,cmd){
    if(!cmd||typeof cmd!=="object")return false;
    const {collective=s.collective,x=s.x,z=s.z}=cmd;
    if(![collective,x,z].every(Number.isFinite))return false;
    const xx=clamp(x,-1,1),zz=clamp(z,-1,1),n=Math.max(1,Math.hypot(xx,zz));
    s.collective=clamp(collective,0,1);s.x=xx/n;s.z=zz/n;return true;
  }
  function setPhase(s,p){if(!Number.isFinite(p))return false;s.phaseBase=wrap(p);s.ticks=0;s.remainder=0;return true;}
  function setPlaying(s,value){s.playing=Boolean(value);s.remainder=0;}
  function advance(s,seconds){
    if(!s.playing||!Number.isFinite(seconds)||seconds<=0)return 0;
    const capped=Math.min(seconds,DT*MAX_STEPS);
    s.droppedSeconds+=seconds-capped;
    s.remainder+=capped;
    const steps=Math.min(MAX_STEPS,Math.floor((s.remainder+1e-12)/DT));
    s.remainder=Math.max(0,s.remainder-steps*DT);s.ticks+=steps;
    if(s.ticks>=1200000){s.phaseBase=phase(s);s.ticks=0;}
    return steps;
  }
  function kinematics(s){
    const p=phase(s),sx=.16*s.x,sz=.16*s.z,center=[0,1.2+.25*s.collective,0];
    const normal=norm([-sx,1,-sz]),ex=norm([1,sx,0]),ez=norm(cross(ex,normal));
    const blades=[];
    for(let i=0;i<4;i++){
      const a=wrap(p+i*TAU/4),sin=Math.sin(a),cos=Math.cos(a);
      const beta=PITCH*s.collective+HARMONIC*(s.x*sin+s.z*cos);
      const plate=center.map((v,j)=>v+RING*(ex[j]*sin+ez[j]*cos));
      const hornX=.30*Math.cos(beta),hornZ=RING;
      const horn=[hornX*cos+hornZ*sin,HUB+.30*Math.sin(beta),-hornX*sin+hornZ*cos];
      blades.push({azimuth:a,pitch:beta,plate,horn});
    }
    return {phase:p,center,normal,ex,ez,blades};
  }
  return {TAU,DT,RATE,MAX_STEPS,HUB,RING,createState,phase,setControls,setPhase,setPlaying,advance,kinematics};
}
export const {TAU,DT,RATE,MAX_STEPS,HUB,RING,createState,phase,setControls,setPhase,setPlaying,advance,kinematics}=makeRotorMechanics();
