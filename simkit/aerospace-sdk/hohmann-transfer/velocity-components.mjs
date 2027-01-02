// Original Blueback classroom-only local-axis visualization.
// Same signed components as the existing fictional-orbit readout; schematic, not navigation.
import {localVelocityAtFraction} from './transfer.mjs';
export function velocityComponents(t,fraction){
  const {radial,transverse}=localVelocityAtFraction(t,fraction);
  // One isotropic velocity scale, shared across the three classroom cases.
  const k=120/Math.sqrt(t.mu/Math.min(t.ri,t.rf));
  const x=30,y=108,tx=x+transverse*k,ry=y-radial*k;
  const num=v=>v.toFixed(3);
  const signed=v=>Math.abs(v)<.005?'0.00':(v>0?'+':'−')+Math.abs(v).toFixed(2);
  const label=signed(radial), tangent=transverse.toFixed(2), total=Math.hypot(radial,transverse).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" role="img" aria-label="Local velocity components. Radial ${label} metres per second, prograde ${tangent} metres per second, total speed ${total} metres per second."><rect width="400" height="220" rx="9" fill="#0c1524"/>
  <g font-family="system-ui, sans-serif">
    <text x="14" y="19" font-size="14" fill="#eef2f8" font-weight="600">Velocity in local axes</text>
    <path d="M 30 31 V 185 M 30 108 H 210" stroke="#8599af" stroke-width="1" stroke-dasharray="2 4" fill="none"/>
    <text x="36" y="40" fill="#b6cbdc" font-size="10">Outward</text><text x="36" y="181" fill="#b6cbdc" font-size="10">Inward</text><text x="156" y="101" fill="#b6cbdc" font-size="10">Prograde</text>
    <line id="component-transverse" x1="${num(x)}" y1="${num(y)}" x2="${num(tx)}" y2="${num(y)}" stroke="#8bc8e9" stroke-width="5" stroke-linecap="round"/>
    <line id="component-radial" x1="${num(tx)}" y1="${num(y)}" x2="${num(tx)}" y2="${num(ry)}" stroke="#f6bd64" stroke-width="4" stroke-linecap="round"/>
    <line id="component-resultant" x1="${num(x)}" y1="${num(y)}" x2="${num(tx)}" y2="${num(ry)}" stroke="#c4a9ff" stroke-width="2" stroke-dasharray="5 3" stroke-linecap="round"/>
    <circle cx="${num(x)}" cy="${num(y)}" r="3" fill="#eef2f8"/><circle cx="${num(tx)}" cy="${num(ry)}" r="3.5" fill="#c4a9ff"/>
    <g font-size="12" fill="#b6cbdc">
      <text x="230" y="46" fill="#8bc8e9">Prograde component</text><text id="transverse-value" x="230" y="64" fill="#eef2f8" font-size="14">${tangent} m/s</text>
      <text x="230" y="90" fill="#f6bd64">Radial component</text><text id="radial-value" x="230" y="108" fill="#eef2f8" font-size="14">${label} m/s</text>
      <text x="230" y="134" fill="#c4a9ff">Resultant speed</text><text id="resultant-value" x="230" y="152" fill="#eef2f8" font-size="14">${total} m/s</text>
    </g>
    <text x="14" y="207" fill="#b6cbdc" font-size="11">Same scale for both components and the resultant.</text>
  </g></svg>`;
}
