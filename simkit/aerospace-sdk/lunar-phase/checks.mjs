// Shared deterministic educational checks; fixture data provenance in evidence README.
export function runChecks(geom, approx) {
 const results=[];
 function check(name, f) {
   try{const details=f();results.push({name,pass:true,...(details??{})});}catch(e){results.push({name,pass:false,error:String(e)})}
 }
 function close(a,b,t=1e-12){if(!Number.isFinite(a)||Math.abs(a-b)>t)throw Error(`expected ${b}, got ${a}, tol ${t}`)}
 function throws(fn,kind){let ok=false;try{fn()}catch(e){ok=e instanceof kind}if(!ok)throw Error(`expected ${kind.name}`)}
 function bounded(r){if(!(r.illuminatedFraction>=0&&r.illuminatedFraction<=1&&r.phaseAngleRad>=0&&r.phaseAngleRad<=Math.PI))throw Error('nonphysical phase')}
 const geomCases=[
   ['full',[1,0,0],[1,0,0],0,1],
   ['new',[1,0,0],[-1,0,0],Math.PI,0],
   ['quarter',[1,0,0],[0,1,0],Math.PI/2,.5],
   ['gibbous',[1,0,0],[1,1,0],Math.PI/4,(1+Math.SQRT1_2)/2],
   ['crescent',[1,0,0],[-1,1,0],3*Math.PI/4,(1-Math.SQRT1_2)/2],
   ['third axis',[0,0,7],[0,4,0],Math.PI/2,.5],
   ['huge',[Number.MAX_VALUE,Number.MAX_VALUE,0],[3,3,0],0,1],
   ['tiny',[Number.MIN_VALUE,0,0],[1,0,0],0,1],
   ['antiparallel oblique',[1,2,3],[-2,-4,-6],Math.PI,0]
 ];
 for(const [label,a,b,angle,f] of geomCases)check('geometry '+label,()=>{let r=geom(a,b);bounded(r);close(r.phaseAngleRad,angle);close(r.illuminatedFraction,f);close(r.viewLightCosine,Math.cos(angle));return {fraction:r.illuminatedFraction}});
 check('direction order and units invariant',()=>{let a=[1,2,3],b=[4,-5,6];let one=geom(a,b),two=geom(b.map(x=>x*1e9),a.map(x=>x*1e-7));close(one.phaseAngleRad,two.phaseAngleRad);close(one.illuminatedFraction,two.illuminatedFraction)});
 for(const [label,a,kind] of [['zero',[0,0,0],RangeError],['wrong length',[1,0],TypeError],['NaN',[NaN,0,0],TypeError],['infinity',[Infinity,1,0],TypeError],['string',['1',0,0],TypeError],['null',null,TypeError],['sparse',[1,,0],TypeError],['undefined component',[1,undefined,0],TypeError]])check('reject '+label,()=>throws(()=>geom(a,[1,0,0]),kind));
 check('reject bad observer',()=>throws(()=>geom([1,0,0],[0,0,0]),RangeError));
 check('upstream 1992-04-12 fixture',()=>{const r=approx(2448724.5);close(r.phaseAngleRad*180/Math.PI,68.88,.005);close(r.illuminatedFraction,.6801,.00005);return {angleDeg:r.phaseAngleRad*180/Math.PI,fraction:r.illuminatedFraction}});
 const events=[
   ['2024 new moon',[2024,3,8,18,21],0,.01],
   ['2024 first quarter',[2024,3,15,19,13],.5,.03],
   ['2024 full moon',[2024,3,23,23,49],1,.01],
   ['2024 last quarter',[2024,4,1,11,27],.5,.03]
 ];
 for(const [label,utc,reference,tol] of events)check('USNO '+label,()=>{const jde=(Date.UTC(...utc)/86400000)+2440587.5+69.184/86400;const r=approx(jde);bounded(r);close(r.illuminatedFraction,reference,tol);return {jdeTT:jde,fraction:r.illuminatedFraction,absoluteError:Math.abs(r.illuminatedFraction-reference)}});
 for(const d of [NaN,Infinity,'2460000',null])check('reject nonfinite/non-number JDE '+String(d),()=>throws(()=>approx(d),TypeError));
 for(const d of [2415020.4,2488069.6])check('reject out-of-range JDE '+d,()=>throws(()=>approx(d),RangeError));
 check('bounded and deterministic interval sweep',()=>{let n=0,min=1,max=0;for(let j=2415020.5;j<=2488069.5;j+=7.125){const r=approx(j);bounded(r);close(r.illuminatedFraction,approx(j).illuminatedFraction,0);min=Math.min(min,r.illuminatedFraction);max=Math.max(max,r.illuminatedFraction);n++}const end=approx(2488069.5);bounded(end);close(end.illuminatedFraction,approx(2488069.5).illuminatedFraction,0);min=Math.min(min,end.illuminatedFraction);max=Math.max(max,end.illuminatedFraction);return {samples:n+1,min,max}});
 return results;
}
