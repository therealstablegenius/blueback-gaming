/**
 * RIVER RUN · the Missouri River from Kansas City to the Mississippi and down to St. Louis.
 *  The river: real towns at their real places (GPS), real river miles (the Missouri is measured from its mouth:
 *  Kansas City ≈ mile 367), the current pushing you downstream, wing dikes along the banks, sandbars, drift logs
 *  and barge tows. The boat: a top-of-the-line 42 ft offshore center console, twin 450 hp, ~75 mph flat out.
 *  The money: you start with a trip budget; fuel, slip fees, repairs and Howard's toll come out of it.
 * Heading convention: forward = (sin h, cos h).
 */
export const FT = 3.28084, MPH = 2.23694;
/** The river, upstream to downstream: [lon, lat, name or '', river mile, houseboat marina?] */
export const RIVER = Object.freeze([
  [-94.6070, 39.1150, 'Kansas City', 367, true], [-94.5200, 39.1300, '', 360], [-94.4400, 39.1330, 'Sugar Creek', 356], [-94.2300, 39.1900, '', 340],
  [-93.8800, 39.1950, 'Lexington', 317, true], [-93.5200, 39.2130, 'Waverly', 293], [-93.2300, 39.3200, 'Miami', 263], [-92.9800, 39.2500, '', 240],
  [-92.8400, 39.2280, 'Glasgow', 226, true], [-92.7900, 39.0700, '', 210], [-92.7400, 38.9750, 'Boonville', 197, true], [-92.5640, 38.9700, 'Rocheport', 186],
  [-92.4000, 38.8000, '', 166], [-92.1730, 38.5800, 'Jefferson City', 144, true], [-91.9500, 38.6200, '', 130], [-91.7300, 38.6900, '', 116],
  [-91.4410, 38.7060, 'Hermann', 98, true], [-91.2000, 38.6000, '', 80], [-91.0130, 38.5600, 'Washington', 68, true], [-90.8000, 38.6200, '', 52],
  [-90.6500, 38.7000, '', 40], [-90.4840, 38.7830, 'St. Charles', 28, true], [-90.3000, 38.8300, '', 12], [-90.1200, 38.8150, 'The Mississippi', 0],
  [-90.1500, 38.7200, '', -8], [-90.1840, 38.6250, 'St. Louis · the Arch', -15, true], [-90.1950, 38.5600, '', -20], [-90.2400, 38.4900, '', -26],
]);
export const CURRENT = 1.9;           // m/s (~4 mph) downstream
export const FUEL_PRICE = 5.75;       // $/gal at the river marinas
export const SLIP_FEE = 140;          // a night at your own houseboat's slip
export const COSTS = Object.freeze({ dike: 3800, log: 1900, sandbar: 950, barge: 7500, wake: 500, howard: 0.2 });
export const BUDGET = 6000;

/** Fuel burn (gal/hour) for twin 450s at a speed (mph): ~6 gph idling, ~30 at a 45 mph cruise, ~95 flat out. */
export function burnGph(mph, throttle) { return 6 + 0.012 * mph * mph * (0.6 + 0.4 * throttle) + throttle * 18; }

export class Boat {
  constructor() { this.x = 0; this.z = 0; this.hdg = 0; this.v = 0; this.throttle = 0; this.trim = 0; this.rudder = 0; this.fuel = 300; this.roll = 0; this.pitch = 0; this.rpm = 700; this.plane = 0; this.grounded = 0; this.odo = 0; }
  /** inp: { throttle (−0.3..1 target), steer −1..1, trimUp, trimDown }; flow: {x, z} current; depth (m) under the hull */
  step(dt, inp, flow = { x: 0, z: 0 }, depth = 10) {
    this.throttle += (inp.throttle - this.throttle) * Math.min(1, dt * 1.5);
    if (inp.trimUp) this.trim = Math.min(1, this.trim + dt * 0.4); if (inp.trimDown) this.trim = Math.max(-0.5, this.trim - dt * 0.4);
    const top = 33.5 * (0.93 + 0.07 * (this.trim > 0 ? Math.min(1, this.trim * 1.5) : 0));       // ~75 mph with a little trim out
    const thrust = this.fuel > 0 ? this.throttle * 9.2 : 0;                                         // m/s² at full power, light
    // drag: a hump before the hull gets on plane, then easy running; too much trim and it porpoises
    const hump = this.v > 4 && this.v < 11 ? 0.06 : 0;
    const drag = (0.012 + hump) * this.v * Math.abs(this.v) * (this.v > 11 ? 0.32 : 1) + 0.25 * Math.sign(this.v) + (depth < 1.2 ? this.v * 0.8 : 0);
    this.v += (thrust - drag * (this.v > top ? 3 : 1)) * dt; if (this.throttle <= 0.01 && Math.abs(this.v) < 0.3) this.v = 0;
    this.plane += ((this.v > 11 ? 1 : 0) - this.plane) * Math.min(1, dt * 0.8);
    this.rudder += (inp.steer - this.rudder) * Math.min(1, dt * 3);
    const turn = this.rudder * Math.min(1, Math.abs(this.v) / 6) * (0.55 - 0.3 * Math.min(1, this.v / 33)) * Math.sign(this.v || 1);
    this.hdg += turn * dt;
    this.x += (Math.sin(this.hdg) * this.v + flow.x) * dt; this.z += (Math.cos(this.hdg) * this.v + flow.z) * dt; this.odo += Math.abs(this.v) * dt;
    this.roll += (-turn * 0.6 * Math.min(1, this.v / 15) - this.roll) * Math.min(1, dt * 2);
    this.pitch += ((this.v > 4 && this.v < 12 ? 0.12 : 0.03 + this.trim * 0.05) - this.pitch) * Math.min(1, dt * 1.2);
    this.rpm = 700 + this.throttle * 5300 * (0.55 + 0.45 * Math.min(1, this.v / top));
    this.fuel = Math.max(0, this.fuel - burnGph(this.v * MPH, this.throttle) * dt / 3600);
  }
  get mph() { return this.v * MPH; }
}

/** Great Loop planner: the legs, rough miles, locks and the costs of the choices you make (counterclockwise). */
export const GREAT_LOOP = Object.freeze([
  { leg: 'Chicago → the Illinois River → Grafton (Mississippi)', mi: 330, locks: 8 },
  { leg: 'Grafton → Kentucky Lake via the Ohio & Tennessee', mi: 350, locks: 4 },
  { leg: 'Tennessee-Tombigbee Waterway → Mobile', mi: 450, locks: 12 },
  { leg: 'Gulf Coast & Florida, around to the Keys', mi: 900, locks: 0 },
  { leg: 'Atlantic ICW: Florida → Norfolk', mi: 1100, locks: 1 },
  { leg: 'Chesapeake & Delaware Bays → New York City', mi: 420, locks: 0 },
  { leg: 'Hudson River & Erie Canal → Oswego', mi: 360, locks: 33 },
  { leg: 'Lake Ontario, Trent-Severn & Georgian Bay', mi: 700, locks: 44 },
  { leg: 'Lake Huron & Lake Michigan → Chicago', mi: 650, locks: 0 },
]);
/** A season's cost estimate: mpg, fuel price, nights at a marina vs. at anchor, maintenance, food. */
export function loopBudget({ mpg = 1.6, fuel = 5.25, marinaNights = 180, anchorNights = 120, slip = 85, maint = 6000, food = 9000 } = {}) {
  const miles = GREAT_LOOP.reduce((a, l) => a + l.mi, 0);
  const fuelCost = Math.round(miles / mpg * fuel), marina = marinaNights * slip, total = fuelCost + marina + maint + food;
  return { miles, locks: GREAT_LOOP.reduce((a, l) => a + l.locks, 0), fuelCost, marina, maint, food, total, anchorNights };
}
