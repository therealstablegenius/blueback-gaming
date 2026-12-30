import { Obscuration } from './vendor/astronomy-engine-disc.mjs';

// Uniform-brightness circular apparent-disc approximation for educational rendering.
// Radians, not degrees. No ephemerides, propagation, controls or real tracking.
export function discLightFraction(luminousRadius, blockerRadius, separation) {
  if (![luminousRadius, blockerRadius, separation].every(Number.isFinite) ||
      luminousRadius < 1e-5 || luminousRadius > 0.03 ||
      blockerRadius < 1e-5 || blockerRadius >= Math.PI/2 ||
      separation < 0 || separation > Math.PI ||
      blockerRadius/luminousRadius > 1e4) throw new RangeError('unsupported angular disc geometry');
  const a=1, b=blockerRadius/luminousRadius, c=separation/luminousRadius;
  if(c>=a+b) return 1;
  if(c<=Math.abs(a-b)) return 1-Math.min(1,b*b);
  // The upstream formula can lose precision at tangency. Avoid claiming
  // precision outside this bounded visual domain; use a stable segment fallback.
  let covered=Obscuration(a,b,c);
  if(!Number.isFinite(covered) || covered<0 || covered>1 ||
      b>32 || a+b-c<1e-4 || c-Math.abs(a-b)<1e-4) {
    const clamp=x=>Math.max(-1,Math.min(1,x));
    const x=(a*a+(c-b)*(c+b))/(2*c), u=clamp(x/a), v=clamp((c-x)/b);
    // Circular segment in terms of a chord angle, with a small-angle series
    // to avoid sector-minus-triangle cancellation for a very large blocker.
    const segment=z=>{
      if(z<0)return Math.PI-segment(-z);
      const t=Math.acos(z), t2=t*t;
      return t<.05?t*t2*(2/3+t2*(-2/15+t2*4/315)):t-Math.sin(2*t)/2;
    };
    covered=(a*a*segment(u)+b*b*segment(v))/Math.PI;
  }
  return 1-Math.max(0,Math.min(1,covered));
}

// Inputs are original fictional inertial-scene vectors in a common metric frame.
// The blocker must be geometrically in front of the luminous sphere, with
// nonoverlapping radial distance intervals. No atmospheric scattering, limb
// darkening, optical refraction, indirect illumination or physical thermal model.
export function sceneLightFraction(observer, luminousCenter, luminousMeters, blockerCenter, blockerMeters) {
  const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  if(![observer,luminousCenter,blockerCenter].every(vector)||
      ![luminousMeters,blockerMeters].every(v=>Number.isFinite(v)&&v>0))
    throw new RangeError('finite metric vectors and positive radii required');
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const l=sub(luminousCenter,observer), b=sub(blockerCenter,observer);
  const dl=Math.hypot(...l), db=Math.hypot(...b);
  if(!Number.isFinite(dl)||!Number.isFinite(db)||dl<=luminousMeters||db<=blockerMeters)
    throw new RangeError('observer must be outside both spheres');
  const lr=Math.asin(luminousMeters/dl), br=Math.asin(blockerMeters/db);
  const u=l.map(x=>x/dl), v=b.map(x=>x/db);
  const dot=u.reduce((s,x,i)=>s+x*v[i],0);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const separation=Math.atan2(Math.hypot(...cross),dot);
  const front=db+blockerMeters<dl-luminousMeters;
  const behind=dl+luminousMeters<db-blockerMeters;
  if(!front&&!behind) throw new RangeError('ambiguous radial ordering');
  const fraction=discLightFraction(lr,br,separation);
  return {fraction:behind?1:fraction,luminousRadius:lr,blockerRadius:br,separation};
}
