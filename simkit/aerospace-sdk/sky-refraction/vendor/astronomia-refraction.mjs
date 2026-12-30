/**
 * @copyright 2013 Sonia Keys
 * @copyright 2016 commenthol
 * @license MIT
 * Extracted from astronomia v4.1.1 src/refraction.js (pinned provenance beside this file).
 * Standard atmosphere: 1010 mb, 10 °C, yellow light.
 * Only these two exact function bodies and two required bindings are included.
 * Original license in LICENSE.
 */
const { tan } = Math
const D2R = Math.PI / 180

export function bennett (h0) { // (h0 float64)  float64
  // (16.3) p. 106
  const c1 = D2R / 60
  const c731 = 7.31 * D2R * D2R
  const c44 = 4.4 * D2R
  return c1 / tan(h0 + c731 / (h0 + c44))
}

export function saemundsson (h) { // (h float64)  float64
  // (16.4) p. 106
  const c102 = 1.02 * D2R / 60
  const c103 = 10.3 * D2R * D2R
  const c511 = 5.11 * D2R
  return c102 / tan(h + c103 / (h + c511))
}
