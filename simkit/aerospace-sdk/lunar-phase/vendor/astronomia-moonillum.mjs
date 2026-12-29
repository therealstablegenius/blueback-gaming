/**
 * @copyright 2013 Sonia Keys
 * @copyright 2016 commenthol
 * @license MIT (see LICENSE)
 * Narrow excerpt from astronomia v4.1.1, pinned in upstream-provenance.json.
 * Function bodies retained; unrelated exports excluded; local base binding only.
 */
const J2000 = 2451545.0
const JulianCentury = 36525
const D2R = Math.PI / 180

function J2000Century (jde) {
  // The formula is given in a number of places in the book, for example
  // (12.1) p. 87.
  // (22.1) p. 143.
  // (25.1) p. 163.
  return (jde - J2000) / JulianCentury
}

export function illuminated (i) {
  // (41.1) p. 283, also (48.1) p. 345.
  return (1 + Math.cos(i)) * 0.5
}

function pmod (x, y) {
  let r = x % y
  if (r < 0) {
    r += y
  }
  return r
}

function horner (x, ...c) {
  if (Array.isArray(c[0])) {
    c = c[0]
  }
  let i = c.length - 1
  let y = c[i]
  while (i > 0) {
    i--
    y = y * x + c[i]
  }
  return y
}

const base = { J2000Century, illuminated, pmod, horner }

export function phaseAngle3 (jde) { // (jde float64)  float64
  const T = base.J2000Century(jde)
  const D = base.horner(T, 297.8501921 * D2R, 445267.1114034 * D2R,
    -0.0018819 * D2R, D2R / 545868, -D2R / 113065000)
  const m = base.horner(T, 357.5291092 * D2R, 35999.0502909 * D2R,
    -0.0001536 * D2R, D2R / 24490000)
  const m_ = base.horner(T, 134.9633964 * D2R, 477198.8675055 * D2R,
    0.0087414 * D2R, D2R / 69699, -D2R / 14712000)
  return Math.PI - base.pmod(D, 2 * Math.PI) +
    -6.289 * D2R * Math.sin(m_) +
    2.1 * D2R * Math.sin(m) +
    -1.274 * D2R * Math.sin(2 * D - m_) +
    -0.658 * D2R * Math.sin(2 * D) +
    -0.214 * D2R * Math.sin(2 * m_) +
    -0.11 * D2R * Math.sin(D)
}
