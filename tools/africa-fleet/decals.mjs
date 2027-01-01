// One picture sheet for every marking, drawn as vectors. R = where each one sits: [u0, v0, u1, v1].
import sharp from 'sharp';
const S = 1024, r = (x, y, w, h) => [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S];
export const R = { safari: r(8, 8, 496, 186), plate: r(520, 8, 440, 100), gauges: r(8, 210, 560, 200), name: r(8, 430, 1008, 130), reg: r(8, 570, 500, 120), rescue: r(520, 570, 496, 120), panel: r(8, 700, 600, 260), danger: r(620, 700, 396, 60), star: r(620, 780, 200, 200), heli: r(520, 430, 1, 1), dial: r(580, 210, 200, 200) };
const dial = (cx, cy, q, t, a = 30) => { let s = `<circle cx="${cx}" cy="${cy}" r="${q}" fill="#050505" stroke="#8a8a86" stroke-width="3"/>`; for (let i = 0; i <= 10; i++) { const k = (-225 + i * 27) * Math.PI / 180, c = Math.cos(k), n = Math.sin(k); s += `<path d="M${cx + c * q * 0.9} ${cy + n * q * 0.9}L${cx + c * q * 0.72} ${cy + n * q * 0.72}" stroke="#eee8d8" stroke-width="3"/>`; } const k = (-225 + a) * Math.PI / 180; return s + `<path d="M${cx} ${cy}L${cx + Math.cos(k) * q * 0.78} ${cy + Math.sin(k) * q * 0.78}" stroke="#ff6a1a" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="${q * 0.1}" fill="#ddd"/><text x="${cx}" y="${cy + q * 0.52}" font-size="${q * 0.24}" text-anchor="middle" fill="#eee8d8" font-family="sans-serif">${t}</text>`; };
export async function sheet(out) {
  const F = `font-family="DejaVu Sans,sans-serif" font-weight="700"`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
  <g fill="#23301f"><path d="M28 150C90 96 150 128 208 100S330 66 372 96s70 16 112 22l-8 32z" opacity=".92"/><circle cx="410" cy="66" r="34" fill="#b4541c"/><path d="M104 120v-46m0 8c-34-6-46-26-44-40 30-16 62-16 88-2 4 18-12 38-44 42" stroke="#23301f" stroke-width="7"/></g>
  <text x="256" y="188" font-size="44" ${F} text-anchor="middle" fill="#23301f" letter-spacing="4">BLUEBACK SAFARI</text>
  <rect x="520" y="8" width="440" height="100" rx="10" fill="#e9e5d6"/><rect x="528" y="16" width="424" height="84" rx="7" fill="none" stroke="#1c1c1c" stroke-width="4"/><text x="740" y="82" font-size="62" ${F} text-anchor="middle" fill="#1c1c1c">BLUEBACK</text>
  ${dial(110, 310, 92, 'km/h', 8)}${dial(310, 310, 92, 'rpm', 8)}${dial(480, 260, 46, 'fuel', 190)}${dial(480, 362, 46, 'temp', 120)}${dial(680, 310, 96, '', 60)}
  <text x="512" y="540" font-size="124" ${F} text-anchor="middle" fill="#10243d" letter-spacing="26">BLUEBACK</text>
  <text x="258" y="672" font-size="106" ${F} text-anchor="middle" fill="#10243d">BB-AF1</text>
  <text x="768" y="668" font-size="76" ${F} text-anchor="middle" fill="#e8e2cc" letter-spacing="3">BLUEBACK</text>
  <rect x="8" y="700" width="600" height="260" rx="16" fill="#141516"/>${[[80, 770], [200, 770], [320, 770], [80, 890], [200, 890], [320, 890]].map(([x, y], i) => dial(x, y, 52, ['kts', 'att', 'ft', 'turn', 'hdg', 'vs'][i], 30 + i * 37)).join('')}<rect x="392" y="722" width="200" height="150" rx="8" fill="#06121c" stroke="#555"/><path d="M400 840l40-40 34 22 50-60 60 48" stroke="#49c26a" stroke-width="5" fill="none"/><path d="M492 740v120" stroke="#d05cd0" stroke-width="4"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${408 + i * 34}" cy="906" r="10" fill="#9a9a94"/>`).join('')}
  <rect x="620" y="700" width="396" height="60" fill="#b51d12"/><text x="818" y="744" font-size="38" ${F} text-anchor="middle" fill="#fff">DANGER  ROTOR</text></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(out);
}
