// Fictional tabletop rail trolley. SI model dimensions, not real equipment settings.
export const DT=1/60;
// Invented simulated heartbeat budget, not an equipment safety rating.
export const SENSOR_TIMEOUT_S=.25;
const TIME_EPS=1e-12;
export const M=Object.freeze({minX:-3,maxX:2.9,halfLength:.45,wheelR:.14,accel:.8,brake:1.4,maxV:1,barrierX:.9,barrierHalf:.24,margin:.20,insertMaxX:-1,bayMin:1.75,bayMax:2.35});
const {minX,maxX,halfLength,accel,brake,maxV,barrierX,barrierHalf,margin,insertMaxX,bayMin,bayMax}=M;
const limit=barrierX-barrierHalf-halfLength-margin;
export function createRun(){return {tick:0,time:0,x:minX,v:0,command:0,barrier:false,interlock:false,contact:false,complete:false,travel:0,faultReason:null,sensor:{connected:true,sequence:0,measurementTime:0,gap:null,dropTime:null,latchTime:null,latchX:null}};}
export const gap=s=>s.barrier?barrierX-barrierHalf-halfLength-s.x:null;
export const sensorAge=s=>Math.max(0,s.time-s.sensor.measurementTime);
export const sensorStatus=s=>s.sensor.connected?'SYNTHETIC FRESH':s.sensor.latchTime===null?'SYNTHETIC DROPOUT':'SYNTHETIC STALE';
export function dropSignal(s){
 if(s.complete||s.interlock||!s.sensor.connected)return false;
 s.sensor.connected=false;s.sensor.dropTime=s.time;return true;
}
const latch=(s,reason)=>{if(!s.interlock)s.faultReason=reason;s.interlock=true;s.command=0;};
function expireSensor(s){
 if(!s.sensor.connected&&s.sensor.latchTime===null&&sensorAge(s)+TIME_EPS>=SENSOR_TIMEOUT_S){
  s.sensor.latchTime=s.time;s.sensor.latchX=s.x;latch(s,'sensor-stale');
 }
}
export const canInsert=s=>!s.barrier&&!s.complete&&s.x<=insertMaxX;
export function insertBarrier(s){if(!canInsert(s))return false;s.barrier=true;return true;}
export function command(s,d){if(s.complete||s.interlock||(!s.sensor.connected&&d!==0)||![-1,0,1].includes(d))return false;s.command=d;return true;}
export const eligible=s=>!s.complete&&s.sensor.connected&&!s.barrier&&!s.interlock&&!s.contact&&s.x>=bayMin&&s.x<=bayMax&&s.v===0&&s.command===0;
export function record(s){if(!eligible(s))return false;s.complete=true;return true;}
// Exact piecewise constant acceleration until target speed, then constant velocity.
function motion(v,target,dt){const a=(target===0||v*target<0)?brake:accel,delta=target-v;
 if(delta===0)return [v,v*dt];
 const reach=Math.min(dt,Math.abs(delta)/a),next=v+Math.sign(delta)*a*reach;
 return [Math.abs(delta)<=a*dt?target:next,(v+next)*.5*reach+target*(dt-reach)];}
export function step(s,dt=DT){
 if(s.complete||!Number.isFinite(dt)||dt<=0||dt>DT||!Number.isFinite(s.x)||s.x<minX||s.x>maxX||!Number.isFinite(s.v)||Math.abs(s.v)>maxV+1e-9||![-1,0,1].includes(s.command)||!Number.isSafeInteger(s.tick)||s.tick<0||s.tick>=Number.MAX_SAFE_INTEGER||
  !Number.isFinite(s.time)||s.time<0||!s.sensor||typeof s.sensor.connected!=='boolean'||
  !Number.isSafeInteger(s.sensor.sequence)||s.sensor.sequence<0||s.sensor.sequence>s.tick||
  !Number.isFinite(s.sensor.measurementTime)||s.sensor.measurementTime<0||s.sensor.measurementTime>s.time||
  (s.sensor.connected&&(s.sensor.sequence!==s.tick||s.sensor.measurementTime!==s.time))||
  (!s.sensor.connected&&(!Number.isFinite(s.sensor.dropTime)||s.sensor.dropTime!==s.sensor.measurementTime||
   (s.sensor.latchTime!==null&&(!Number.isFinite(s.sensor.latchTime)||s.sensor.latchTime<s.sensor.dropTime||s.sensor.latchTime>s.time||!s.interlock)))))return false;
 expireSensor(s);
 // Conservative one-tick lookahead, assuming max acceleration next tick.
 const v=Math.max(0,s.v),predict=v*v/(2*brake)+v*dt+accel*dt*dt/2+(2*v*accel*dt+accel*accel*dt*dt)/(2*brake);
 if(s.barrier&&(s.command>0||v>0)&&limit-s.x<=predict)latch(s,'barrier');
 let target=s.interlock?0:s.command*maxV;
 if(s.v*target<0)target=0;
 let [nv,dx]=motion(s.v,target,dt);
 const end=s.x+dx,upper=s.barrier?Math.min(maxX,limit):maxX;
 // Swept guard is fallback, not creditworthy braking.
 if(end>upper||end<minX){const before=s.x;s.x=Math.max(minX,Math.min(upper,end));s.travel+=s.x-before;s.v=0;s.command=0;s.contact=true;latch(s,'guard-contact');}
 else{s.x=end;s.travel+=dx;s.v=nv;}
 s.tick++;s.time+=dt;
 // Zero processing/delivery delay. Last measurement is never restamped on dropout.
 if(s.sensor.connected){s.sensor.sequence=s.tick;s.sensor.measurementTime=s.time;s.sensor.gap=gap(s);}
 else expireSensor(s);
 return true;
}
export function report(s){return {trainingOnly:true,model:'fictional tabletop trolley v2',ticks:s.tick,simulatedSeconds:s.time,sensor:{source:'SYNTHETIC',status:sensorStatus(s),sequence:s.sensor.sequence,measurementTimeS:s.sensor.measurementTime,deliveryTimeS:s.sensor.measurementTime,ageS:sensorAge(s),lastGapM:s.sensor.gap,dropTimeS:s.sensor.dropTime,latchTimeS:s.sensor.latchTime,latchPositionM:s.sensor.latchX},faultReason:s.faultReason,positionM:s.x,velocityMps:s.v,signedTravelM:s.travel,barrier:s.barrier,clearanceM:gap(s),interlock:s.interlock,guardContact:s.contact,complete:s.complete};}
