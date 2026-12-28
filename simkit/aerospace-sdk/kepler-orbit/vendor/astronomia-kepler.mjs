/**
 * @copyright 2013 Sonia Keys
 * @copyright 2016 commenthol
 * @license MIT
 * Excerpts from astronomia 4.1.1, commit 6374bf5841c474bb3d5f6f83aded4940331d0207.
 * Function bodies unchanged; local base binding substitutes the upstream module import.
 */
export function pmod (x, y) {
  let r = x % y
  if (r < 0) {
    r += y
  }
  return r
}
const base = { pmod };

export function kepler3 (e, m) { // (e, m float64)  (E float64)
  // adapted from BASIC, p. 206
  m = base.pmod(m, 2 * Math.PI)
  let f = 1
  if (m > Math.PI) {
    f = -1
    m = 2 * Math.PI - m
  }
  let E0 = Math.PI * 0.5
  let d = Math.PI * 0.25
  for (let i = 0; i < 53; i++) {
    const M1 = E0 - e * Math.sin(E0)
    if (m - M1 < 0) {
      E0 -= d
    } else {
      E0 += d
    }
    d *= 0.5
  }
  if (f < 0) {
    return -E0
  }
  return E0
}

export function radius (E, e, a) { // (E, e, a float64)  float64
  // (30.2) p. 195
  return a * (1 - e * Math.cos(E))
}
