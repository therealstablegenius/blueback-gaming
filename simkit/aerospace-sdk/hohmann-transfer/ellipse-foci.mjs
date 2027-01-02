// Original Blueback classroom geometry. Fictional two-body orbit; no navigation or telemetry.
import {atFraction} from './transfer.mjs';

export function ellipseFoci(t, fraction) {
  const p=atFraction(t,fraction), a=t.a, c=a*t.e, b=a*Math.sqrt(1-t.e*t.e);
  // Solver coordinates are relative to the gravitational focus (0,0).
  const cx=-c, otherX=-2*c;
  const d1=p.radius, d2=Math.hypot(p.x-otherX,p.y);
  return {a,b,e:Math.abs(t.e),cx,otherX,x:p.x,y:p.y,d1,d2,sum:d1+d2};
}

export function ellipseFociDiagram(t,fraction) {
  const m=ellipseFoci(t,fraction);
  const k=136/m.a, cx=200, cy=167;
  // Center the full ellipse in the panel. Both foci and all segments share the same geometric scale.
  const project=(x,y)=>[cx+(x-m.cx)*k,cy-y*k];
  const [fx,fy]=project(0,0), [gx,gy]=project(m.otherX,0), [px,py]=project(m.x,m.y);
  const f=n=>n.toFixed(4), km=n=>(n/1000).toFixed(2);
  const circle=m.e===0;
  const legend=circle?'Both foci coincide at the center.':'The hollow focus is geometric, not a second body.';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 368" role="img" aria-label="Ellipse geometry. Eccentricity ${m.e.toFixed(3)}. Distances to the gravitational and geometric foci are ${km(m.d1)} and ${km(m.d2)} kilometres, with constant sum ${km(m.sum)} kilometres. ${legend}">
    <rect width="400" height="368" rx="9" fill="#0c1524"/>
    <g font-family="system-ui, sans-serif">
      <text x="16" y="20" fill="#eef2f8" font-size="15" font-weight="600">Kepler’s first law: two foci</text>
      <ellipse id="foci-ellipse" cx="${cx}" cy="${cy}" rx="136" ry="${f(m.b*k)}" fill="#172739" stroke="#98abc1" stroke-width="1.4"/>
      <line x1="64" y1="${cy}" x2="336" y2="${cy}" stroke="#849caf" stroke-dasharray="4 4"/>
      <line id="foci-distance-1" x1="${f(fx)}" y1="${f(fy)}" x2="${f(px)}" y2="${f(py)}" stroke="#f6bd64" stroke-width="2.5"/>
      <line id="foci-distance-2" x1="${f(gx)}" y1="${f(gy)}" x2="${f(px)}" y2="${f(py)}" stroke="#8bc8e9" stroke-width="2" stroke-dasharray="5 3"/>
      <circle id="gravitational-focus" cx="${f(fx)}" cy="${f(fy)}" r="4.5" fill="#f6bd64"/>
      <circle id="geometric-focus" cx="${f(gx)}" cy="${f(gy)}" r="${circle?7:4.5}" fill="none" stroke="#8bc8e9" stroke-width="1.6"/>
      <circle id="foci-current" cx="${f(px)}" cy="${f(py)}" r="5" fill="#eef2f8" stroke="#0c1524" stroke-width="1.5"/>
      <text x="16" y="319" fill="#f6bd64" font-size="12">Gravity focus: ${km(m.d1)} km</text>
      <text x="216" y="319" fill="#8bc8e9" font-size="12">Other: ${km(m.d2)} km</text>
      <text id="foci-sum" x="16" y="338" fill="#eef2f8" font-size="12" font-weight="600">Sum: ${km(m.sum)} km</text>
      <text id="foci-eccentricity" x="216" y="338" fill="#eef2f8" font-size="12">Eccentricity: ${m.e.toFixed(3)}</text>
      <text x="16" y="357" fill="#b6cbdc" font-size="11">${legend}</text>
    </g>
  </svg>`;
}
