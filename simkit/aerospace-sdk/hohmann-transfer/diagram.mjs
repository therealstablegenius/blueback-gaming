import {atFraction,sampleArc,velocityAtFraction,gravityAtFraction,localVelocityAtFraction} from './transfer.mjs';
// Original scale diagram; no geography or third-party visual assets.
export function diagram(t, fraction=0, tier='medium'){
  const scale=143/Math.max(t.ri,t.rf), cx=200, cy=162;
  const project=p=>[cx+p.x*scale,cy-p.y*scale];
  const f=v=>v.toFixed(3);
  const points=sampleArc(t,tier).map(p=>project(p).map(f).join(',')).join(' ');
  const [x,y]=project(atFraction(t,fraction));
  // 32 SVG units per circular speed at the smaller radius; same scale for all three classroom scenarios.
  const {vx,vy}=velocityAtFraction(t,fraction), speed=Math.hypot(vx,vy);
  const velocityScale=32/Math.sqrt(t.mu/Math.min(t.ri,t.rf));
  const dx=vx*velocityScale,dy=-vy*velocityScale,tipX=x+dx,tipY=y+dy;
  const ux=dx/Math.hypot(dx,dy),uy=dy/Math.hypot(dx,dy);
  const arrowHead=[[tipX,tipY],[tipX-7*ux-4*uy,tipY-7*uy+4*ux],[tipX-7*ux+4*uy,tipY-7*uy-4*ux]].map(p=>p.map(f).join(',')).join(' ');
  // Separate unit scale: 56 SVG units per gravity magnitude at the smaller radius.
  const {ax,ay}=gravityAtFraction(t,fraction), gravity=Math.hypot(ax,ay);
  const gravityScale=56/(t.mu/Math.min(t.ri,t.rf)**2);
  const gx=ax*gravityScale,gy=-ay*gravityScale, gLength=Math.hypot(gx,gy);
  const gtipX=x+gx,gtipY=y+gy, gux=gx/gLength,guy=gy/gLength;
  const head=Math.min(6,gLength*.6), halfWidth=head*.5;
  const gravityHead=[[gtipX,gtipY],[gtipX-head*gux-halfWidth*guy,gtipY-head*guy+halfWidth*gux],[gtipX-head*gux+halfWidth*guy,gtipY-head*guy-halfWidth*gux]].map(p=>p.map(f).join(',')).join(' ');
  // Four exact elliptical sectors, bounded by focus radii at quarter-coast times.
  // The arc command uses the same spatial scale as the orbit; equal areas follow Kepler's second law.
  const rx=f(t.a*scale),ry=f(t.a*Math.sqrt(1-t.e*t.e)*scale);
  const boundaries=Array.from({length:5},(_,i)=>project(atFraction(t,i/4)).map(f));
  const sectors=boundaries.slice(0,-1).map(([sx,sy],i)=>{
    const [ex,ey]=boundaries[i+1];
    return `<path data-quarter="${i+1}" d="M ${cx} ${cy} L ${sx} ${sy} A ${rx} ${ry} 0 0 0 ${ex} ${ey} Z" fill="${i%2?'#224159':'#314f62'}" stroke="#7593a8" stroke-width=".65"/>`;
  }).join('');
  // Accumulated area is measured from departure, not geometric angle.
  // Signed-eccentricity half-orbit uses the same ellipse and SVG sweep as the four sectors.
  const elapsedArea=fraction===0?'':`<path id="elapsed-swept-area" d="M ${cx} ${cy} L ${boundaries[0].join(' ')} A ${rx} ${ry} 0 0 0 ${f(x)} ${f(y)} Z" fill="#f6bd64" fill-opacity=".32" stroke="#f6bd64" stroke-opacity=".8" stroke-width=".85"/>`;
  // Equal-length local tangent is a direction reference, not a speed vector.
  const local=localVelocityAtFraction(t,fraction), angle=local.angleDegrees;
  const displayAngle=Math.abs(angle)<.05?0:angle;
  const angleLabel=displayAngle===0?'0.0° (tangential)':`${displayAngle>0?'+':'−'}${Math.abs(displayAngle).toFixed(1)}° (${angle>0?'outward':'inward'})`;
  const tangentGuide=displayAngle===0?'':`<line id="local-tangent-guide" x1="${f(x)}" y1="${f(y)}" x2="${f(x+local.tangentX*34)}" y2="${f(y-local.tangentY*34)}" stroke="#e0f2ef" stroke-width="1.6" stroke-dasharray="2 3" aria-hidden="true"/>`;
  const r1=f(t.ri*scale),r2=f(t.rf*scale);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 332" font-family="system-ui, sans-serif" role="img" aria-label="Scaled circular departure and arrival orbits joined by a half-ellipse with a moving classroom spacecraft. Violet arrow shows its instantaneous velocity direction and relative speed. Dashed coral arrow shows gravitational acceleration toward the focus. Four shaded sectors cover equal areas in equal coast-time intervals. Amber shading shows the area already swept since departure. The pale dotted guide shows the prograde local tangent when it differs from the violet velocity direction. The signed flight-path angle is positive outward and negative inward.">
  <rect width="400" height="332" rx="9" fill="#0c1524"/>
  <g id="equal-time-sectors" aria-hidden="true">${sectors}</g>
  <g id="elapsed-area" role="img" aria-label="Swept area since departure: ${(fraction*100).toFixed(1)} percent of the half orbit">${elapsedArea}</g>
  <circle cx="200" cy="162" r="${r1}" fill="none" stroke="#73c6e4" stroke-width="1.6" stroke-dasharray="4 4"/>
  <circle cx="200" cy="162" r="${r2}" fill="none" stroke="#8cb882" stroke-width="1.6"/>
  <polyline points="${points}" fill="none" stroke="#f6bd64" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="200" cy="162" r="6" fill="#b9c8d8"/><text x="200" y="183" fill="#e5edf5" text-anchor="middle" font-size="11">Focus (not to scale)</text>
  ${tangentGuide}
  <g role="img" aria-label="Instantaneous velocity ${speed.toFixed(2)} metres per second">
    <line id="velocity-vector" x1="${f(x)}" y1="${f(y)}" x2="${f(tipX)}" y2="${f(tipY)}" stroke="#c4a9ff" stroke-width="2.5" stroke-linecap="round"/>
    <polygon points="${arrowHead}" fill="#c4a9ff"/>
  </g>
  <g role="img" aria-label="Gravitational acceleration ${gravity.toFixed(2)} metres per second squared toward the focus">
    <line id="gravity-vector" x1="${f(x)}" y1="${f(y)}" x2="${f(gtipX)}" y2="${f(gtipY)}" stroke="#ff9e9e" stroke-width="2.3" stroke-dasharray="3 2" stroke-linecap="butt"/>
    <polygon points="${gravityHead}" fill="#ff9e9e"/>
  </g>
  <circle cx="${f(x)}" cy="${f(y)}" r="4.5" fill="#ffffff" stroke="#f6bd64" stroke-width="2"/>
  <text x="200" y="244" text-anchor="middle" font-size="12" fill="#b6cbdc">4 equal-time sectors · ${(t.coastSeconds/240).toFixed(1)} min each</text>
  <text id="elapsed-area-label" x="200" y="263" text-anchor="middle" font-size="12" fill="#f6bd64">Area swept: ${(fraction*100).toFixed(1)}%</text>
  <text id="flight-path-angle" aria-label="Flight-path angle: ${angleLabel}" x="200" y="282" text-anchor="middle" font-size="12" fill="#e0f2ef">Path angle: ${displayAngle===0?'0.0°':(displayAngle>0?'+':'−')+Math.abs(displayAngle).toFixed(1)+'°'}</text>
  <text x="14" y="313" font-size="12" fill="#73c6e4">Departure</text><text x="133" y="313" font-size="12" fill="#8cb882">Arrival</text><text x="247" y="313" font-size="12" fill="#f6bd64">Transfer arc</text>
  </svg>`;
}
