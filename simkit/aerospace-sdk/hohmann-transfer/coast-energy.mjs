// Original Blueback fictional two-body classroom energy readout; no guidance or real ephemeris.
import {atFraction} from './transfer.mjs';

export function coastEnergy(t, fraction) {
  const {radius, speed} = atFraction(t, fraction);
  const kinetic = speed * speed / 2; // J/kg
  const potential = -t.mu / radius;
  return {kinetic, potential, total: kinetic + potential};
}

// Signed bars have one zero and one scale for all three fixed classroom scenarios.
// The existing classroom scenarios share the smaller radius and gravitational parameter.
// Independent of orbit display quality tier.
export function coastEnergyDiagram(t, fraction) {
  const energy = coastEnergy(t, fraction);
  const limit = t.mu / Math.min(t.ri, t.rf);
  const zero = 200, scale = 155 / limit;
  const fmt = value => {
    const magnitude = Math.abs(value / 1e6);
    const number = magnitude >= 10000 || (magnitude > 0 && magnitude < .005)
      ? magnitude.toExponential(2) : magnitude.toFixed(2);
    return (value < 0 ? '−' : '') + number;
  };
  const rows = [
    ['kinetic', 'Kinetic', energy.kinetic, '#8bc8e9', 83],
    ['potential', 'Gravitational potential', energy.potential, '#f6bd64', 136],
    ['total', 'Total mechanical', energy.total, '#c4a9ff', 189],
  ];
  const bars = rows.map(([id, label, value, color, y]) => {
    const tip = zero + value * scale;
    return `<text x="15" y="${y-10}" fill="${color}" font-size="13">${label}</text>
      <text id="energy-${id}-value" x="385" y="${y-10}" text-anchor="end" fill="#eef2f8" font-size="13">${fmt(value)} MJ/kg</text>
      <rect id="energy-${id}-bar" x="${Math.min(zero,tip).toFixed(3)}" y="${y}" width="${Math.abs(tip-zero).toFixed(3)}" height="12" rx="2" fill="${color}"/>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 236" role="img" aria-label="Coast energy per kilogram. Kinetic ${fmt(energy.kinetic)}, gravitational potential ${fmt(energy.potential)}, total mechanical ${fmt(energy.total)}, all in megajoules per kilogram.">
    <rect width="400" height="236" rx="9" fill="#0c1524"/>
    <g font-family="system-ui, sans-serif">
      <text x="15" y="21" font-size="15" fill="#eef2f8" font-weight="600">Energy during coast</text>
      <g font-size="11" fill="#b6cbdc"><text x="45" y="43">−${fmt(limit)}</text><text x="200" y="43" text-anchor="middle">0</text><text x="355" y="43" text-anchor="end">+${fmt(limit)} MJ/kg</text></g>
      <path d="M45 49 H355 M200 49 V207" fill="none" stroke="#8599af" stroke-width="1" stroke-dasharray="2 4"/>
      ${bars}
      <text x="15" y="223" font-size="11" fill="#b6cbdc">Same signed energy scale for every bar.</text>
    </g></svg>`;
}
