// Original Blueback educational visualization for an ideal, fictional two-body coast.
// No guidance, tracking, or real ephemeris. The existing trajectory solver is unchanged.
import {atFraction,localVelocityAtFraction} from './transfer.mjs';

export function coastMomentum(t,fraction){
  const {radius}=atFraction(t,fraction);
  const {transverse}=localVelocityAtFraction(t,fraction);
  return {radius,transverse,specific:radius*transverse}; // m²/s
}

export function coastMomentumDiagram(t,fraction){
  const departure=coastMomentum(t,0), current=coastMomentum(t,fraction);
  // Identical axis scales for both rectangles in the selected fictional scenario.
  const maxR=Math.max(t.ri,t.rf), maxV=departure.specific/Math.min(t.ri,t.rf);
  const fmt=n=>n.toFixed(2), p=n=>n.toFixed(4);
  const columns=[['departure','Departure',departure,16],['current','Current',current,216]];
  const shapes=columns.map(([id,label,m,x])=>{
    const w=164*m.radius/maxR, h=90*m.transverse/maxV, y=138-h;
    return `<g>
      <text x="${x}" y="36" font-weight="600" fill="#eef2f8" font-size="13">${label}</text>
      <rect x="${x}" y="48" width="164" height="90" fill="none" stroke="#62798e" stroke-dasharray="3 3"/>
      <rect id="momentum-${id}-rect" x="${x}" y="${p(y)}" width="${p(w)}" height="${p(h)}" fill="#8bc8e9" fill-opacity=".65" stroke="#b7e5fc"/>
      <path d="M${x} 144 H${x+164}" stroke="#8599af"/><text x="${x}" y="157" font-size="11" fill="#b6cbdc">Radius →</text>
      <text id="momentum-${id}-radius" x="${x}" y="178" font-size="12" fill="#eef2f8">${fmt(m.radius/1000)} km</text>
      <text id="momentum-${id}-speed" x="${x}" y="195" font-size="12" fill="#eef2f8">${fmt(m.transverse)} m/s</text>
      <text id="momentum-${id}-value" x="${x}" y="213" font-size="12" fill="#f6bd64">${fmt(m.specific/1e9)} × 10⁹ m²/s</text>
    </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 253" role="img" aria-label="Specific angular momentum during coast. Departure ${fmt(departure.specific/1e9)} and current ${fmt(current.specific/1e9)} billion square metres per second. Width is radius, height is transverse speed; their product is represented by the equal rectangle areas.">
    <rect width="400" height="253" rx="9" fill="#0c1524"/>
    <g font-family="system-ui, sans-serif">
      <text x="16" y="18" font-size="15" font-weight="600" fill="#eef2f8">Angular momentum during coast</text>
      ${shapes}
      <text x="16" y="237" fill="#b6cbdc" font-size="11">Height = transverse speed; width = radius.</text>
      <text x="16" y="249" fill="#b6cbdc" font-size="10">Area represents their product, per unit mass.</text>
    </g></svg>`;
}
