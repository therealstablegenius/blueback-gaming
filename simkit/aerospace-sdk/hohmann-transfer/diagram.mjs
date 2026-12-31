import {atFraction,sampleArc} from './transfer.mjs';
// Original scale diagram; no geography or third-party visual assets.
export function diagram(t, fraction=0, tier='medium'){
  const scale=143/Math.max(t.ri,t.rf), cx=200, cy=162;
  const project=p=>[cx+p.x*scale,cy-p.y*scale];
  const f=v=>v.toFixed(3);
  const points=sampleArc(t,tier).map(p=>project(p).map(f).join(',')).join(' ');
  const [x,y]=project(atFraction(t,fraction));
  const r1=f(t.ri*scale),r2=f(t.rf*scale);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 332" font-family="system-ui, sans-serif" role="img" aria-label="Scaled circular departure and arrival orbits joined by a half-ellipse with a moving classroom spacecraft">
  <rect width="400" height="332" rx="9" fill="#0c1524"/>
  <circle cx="200" cy="162" r="${r1}" fill="none" stroke="#73c6e4" stroke-width="1.6" stroke-dasharray="4 4"/>
  <circle cx="200" cy="162" r="${r2}" fill="none" stroke="#8cb882" stroke-width="1.6"/>
  <polyline points="${points}" fill="none" stroke="#f6bd64" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="200" cy="162" r="6" fill="#b9c8d8"/><text x="200" y="183" fill="#e5edf5" text-anchor="middle" font-size="11">Focus (not to scale)</text>
  <circle cx="${f(x)}" cy="${f(y)}" r="4.5" fill="#ffffff" stroke="#f6bd64" stroke-width="2"/>
  <text x="14" y="313" font-size="12" fill="#73c6e4">Departure</text><text x="133" y="313" font-size="12" fill="#8cb882">Arrival</text><text x="247" y="313" font-size="12" fill="#f6bd64">Transfer arc</text>
  </svg>`;
}
