/** Blueback civilian simulation SDK: lower US Standard Atmosphere 1976.
 * Original implementation of published hydrostatic equations; no real-time weather.
 * Metres, kelvin, pascals, kg/m³, metres/second. Offline educational use only.
 * Upper bound deliberately 80 km geometric: uniform dry-air composition here.
 * Result order matches existing tuple [T,p,rho,sound speed] in
 * AtmosphereAeroSolver, without silently changing its active flight consumers.
 */
export const CONSTANTS=Object.freeze({radiusM:6356766,g0:9.80665,gasR:8314.32/28.9644,gamma:1.4,seaT:288.15,seaP:101325,maxGeometricM:80000});
const {radiusM,g0,gasR,gamma,seaT,seaP,maxGeometricM}=CONSTANTS;
export const MAX_GEOPOTENTIAL_M=radiusM*maxGeometricM/(radiusM+maxGeometricM);
const bounds=[0,11000,20000,32000,47000,51000,71000,84852];
const slopes=[-.0065,0,.001,.0028,0,-.0028,-.002];
const pressure=(p,t,l,dh)=>l===0?p*Math.exp(-g0*dh/(gasR*t)):p*Math.exp(-g0/(gasR*l)*Math.log1p(l*dh/t));
const bases=[];
let t=seaT,p=seaP;
for(let i=0;i<slopes.length;i++){
 const h=bounds[i],l=slopes[i],dh=bounds[i+1]-h;
 bases.push(Object.freeze({h,l,t,p}));p=pressure(p,t,l,dh);t+=l*dh;
}
export const LAYERS=Object.freeze(bases);
function within(value,max,label){
 if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>max)throw new RangeError(`${label} must be finite and in [0, ${max}] m`);
 return value;
}
export function geometricToGeopotential(z){within(z,maxGeometricM,'geometric altitude');return radiusM*z/(radiusM+z);}
export function geopotentialToGeometric(h){within(h,MAX_GEOPOTENTIAL_M,'geopotential altitude');return radiusM*h/(radiusM-h);}
/** Reusable output Float64Array, not a coercing or mutating global state. */
export function sampleGeopotential(h,out=new Float64Array(4)){
 within(h,MAX_GEOPOTENTIAL_M,'geopotential altitude');
 if(!(out instanceof Float64Array)||out.length<4)throw new TypeError('out must be Float64Array(4+)');
 let i=0;while(i+1<bases.length&&h>=bases[i+1].h)i++;
 const b=bases[i],dh=h-b.h,temperature=b.t+b.l*dh,staticPressure=pressure(b.p,b.t,b.l,dh);
 out[0]=temperature;out[1]=staticPressure;out[2]=staticPressure/(gasR*temperature);out[3]=Math.sqrt(gamma*gasR*temperature);return out;
}
export function sampleGeometric(z,out=new Float64Array(4)){return sampleGeopotential(geometricToGeopotential(z),out);}
