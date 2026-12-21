/**
 * START YO DIESEL — the rules of Truck It Up! (PTX Howard Rice Media) and a heavy-truck model.
 * RULES (exactly the board game's): 24 stops clockwise from Kansas City GO. Everyone starts at GO with $50,000.
 *  Roll two dice; move by either die or their sum. Land on freight and the broker pays the printed amount, then
 *  answer one Freight Math card for $10,000 more. GO pays $20,000 passing or landing. Flat Tire: pay $10,000,
 *  end your turn. Storm: road closed, miss your next turn. Go to Jail: straight to Jail (stop 19), miss your
 *  next turn, no GO payday. Jail: just visiting. First to END a turn with $1,000,000 cash wins.
 * TRUCK: a Class 8 tractor (450 hp, 1,750 lb-ft) with an 18-speed-style 10-gear box and a 53 ft trailer whose
 *  weight is the load; air brakes with lag and a pressure tank, a 3-stage engine brake, rolling and air drag,
 *  and an articulated trailer that follows the kingpin (and jackknifes if you let it).
 */
export const ROUTE = Object.freeze([
  ['Kansas City GO', 0], ['Omaha', 40000, 'Grain'], ['Des Moines', 50000, 'Farm equipment'], ['Flat Tire', 0], ['St. Paul', 60000, 'Paper rolls'], ['Milwaukee', 65000, 'Machine parts'],
  ['Chicago', 80000, 'Rail freight'], ['Detroit', 70000, 'Auto parts'], ['Storm', 0], ['Cleveland', 60000, 'Steel coils'], ['Pittsburgh', 55000, 'Pipe fittings'], ['Baltimore', 75000, 'Port freight'],
  ['Go to Jail', 0], ['Richmond', 45000, 'Furniture'], ['Charlotte', 50000, 'Textiles'], ['Flat Tire', 0], ['Atlanta', 75000, 'Retail freight'], ['Memphis', 65000, 'Air cargo'],
  ['Jail', 0], ['Dallas', 70000, 'Electronics'], ['Storm', 0], ['Tulsa', 55000, 'Pump equipment'], ['Wichita', 65000, 'Aircraft parts'], ['Topeka', 40000, 'Building supplies'],
]);
export const CARDS = Object.freeze([
  ['A load pays $4,000 and costs $1,300. How much remains?', '$2,700', ['$1,300', '$3,700']],
  ['You drive 100 empty miles and 400 loaded miles. What share was empty?', '20%', ['25%', '40%']],
  ['Which pays more per mile: $900 for 300 miles or $1,200 for 600 miles?', '$900 for 300 miles', ['$1,200 for 600 miles', 'They are equal']],
  ['At 8 miles per gallon, how much fuel does a 400-mile trip use?', '50 gallons', ['40 gallons', '80 gallons']],
  ['Fuel costs $350, tolls cost $80, and other costs total $470. What is the break-even payout?', '$900', ['$820', '$980']],
  ['A $1,500 load goes 500 miles out. You return 500 miles empty. What is your revenue per mile?', '$1.50', ['$3.00', '$0.75']],
  ['Load A pays $2,000 and costs $700. Load B pays $1,800 and costs $400. Which leaves more cash?', 'Load B', ['Load A', 'They are equal']],
  ['You expect 450 miles and want $3 per mile. The broker offers $1,200. How much more do you ask for?', '$150', ['$100', '$250']],
]);
export const START_CASH = 50000, GO_PAY = 20000, CARD_BONUS = 10000, FLAT_COST = 10000, WIN_CASH = 1000000, JAIL = 18, GO_TO_JAIL = 12;

/** What happens moving `steps` from `pos` (0-based). Matches the Connected Kit's settle(). */
export function settle(pos, steps, correct = false) {
  const path = pos + steps, stop = path % 24, jail = stop === GO_TO_JAIL, [name, freight] = ROUTE[stop];
  const go = !jail && path >= 24 ? GO_PAY : 0, bonus = freight && correct ? CARD_BONUS : 0, repair = name === 'Flat Tire' ? -FLAT_COST : 0;
  return { stop, pos: jail ? JAIL : stop, name, skip: jail || name === 'Storm', freight, go, bonus, repair, total: freight + go + bonus + repair };
}
/** The broker's options for a roll: either die or the sum (duplicates removed). */
export function options(pos, dice) { return [...new Set([dice[0], dice[1], dice[0] + dice[1]])].map((steps) => ({ steps, ...settle(pos, steps) })); }
/** One-line broker call, like the board game's dispatch. */
export function brokerLine(o) {
  const $ = (v) => '$' + v.toLocaleString('en-US'), [, , cargo] = ROUTE[o.stop];
  let t = o.freight ? `${cargo} pays ${$(o.freight)}.` : o.repair ? `Road service costs ${$(-o.repair)}.` : o.stop === GO_TO_JAIL ? 'Move to Jail, stop 19. Miss your next turn. No GO payday.' : o.skip ? 'Road closed. Miss your next turn.' : o.stop === JAIL ? 'Just visiting.' : 'Kansas City payday.';
  if (o.go) t += ` Collect ${$(o.go)} at GO.`;
  return `${o.steps} stop${o.steps > 1 ? 's' : ''} to ${ROUTE[o.stop][0]} (#${o.stop + 1}). ${t}`;
}

/** The game table: 2–6 drivers, human or AI. rng() for tests. */
export class Table {
  constructor(drivers, rng = Math.random) {
    this.rng = rng; this.drivers = drivers.map((d, i) => ({ id: i, name: d.name, ai: !!d.ai, color: d.color, cash: START_CASH, pos: 0, skip: false, deliveries: 0 }));
    this.turn = 0; this.phase = 'roll'; this.dice = null; this.card = null; this.deck = []; this.log = []; this.winner = null; this.last = null;
  }
  get cur() { return this.drivers[this.turn]; }
  roll() { if (this.phase !== 'roll') throw new Error('not time to roll'); const r = () => 1 + Math.floor(this.rng() * 6); this.dice = [r(), r()]; this.phase = 'move'; return this.dice; }
  options() { return this.phase === 'move' ? options(this.cur.pos, this.dice) : []; }
  /** Move. Returns the settlement; freight puts the table in 'quiz'. */
  move(steps) {
    const d = this.cur, [a, b] = this.dice || [];
    if (this.phase !== 'move' || ![a, b, a + b].includes(steps)) throw new Error('illegal move');
    const s = settle(d.pos, steps); d.pos = s.pos; d.cash += s.go + s.repair + s.freight; if (s.skip) d.skip = true;
    this.last = s; this.log.push(`${d.name}: ${brokerLine({ ...s, steps })}`);
    if (s.freight) {
      d.deliveries++;
      if (!this.deck.length) this.deck = CARDS.map((_, i) => i);
      const k = this.deck.splice(Math.floor(this.rng() * this.deck.length), 1)[0], [q, ans, wrong] = CARDS[k], answers = [...wrong];
      answers.splice(Math.floor(this.rng() * 3), 0, ans); this.card = { q, ans, answers }; this.phase = 'quiz';
    } else this.endTurn();
    return s;
  }
  answer(a) { if (this.phase !== 'quiz') throw new Error('no card'); const ok = a === this.card.ans; if (ok) this.cur.cash += CARD_BONUS; this.lastAnswer = { ok, correct: this.card.ans }; this.card = null; this.endTurn(); return ok; }
  endTurn() {
    if (this.cur.cash >= WIN_CASH) { this.phase = 'win'; this.winner = this.cur; return; }
    let n = this.drivers.length, t = this.turn;
    for (let k = 0; k < n * 2; k++) { t = (t + 1) % n; const d = this.drivers[t]; if (d.skip) { d.skip = false; this.log.push(`${d.name} misses a turn.`); continue; } break; }
    this.turn = t; this.phase = 'roll'; this.dice = null;
  }
  /** AI dispatcher: best cash this turn, avoid jail and storms, answer right 3 times in 4. */
  aiChoose() { const o = this.options(); o.sort((x, y) => (y.total - (y.skip ? 30000 : 0)) - (x.total - (x.skip ? 30000 : 0))); return o[0].steps; }
  aiAnswer() { return this.rng() < 0.75 ? this.card.ans : this.card.answers.find((x) => x !== this.card.ans); }
}

/* ---------------- the truck ---------------- */
const G = 9.81, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const RIG = Object.freeze({
  tractorKg: 8600, trailerKg: 6800, wheelbase: 6.0, kingpinBack: 5.4, trailerLen: 16.15, trailerAxleBack: 12.5, tireR: 0.52, finalDrive: 3.55,
  gears: [12.8, 9.25, 6.75, 4.9, 3.6, 2.62, 1.89, 1.38, 1.0, 0.73], idle: 650, governor: 2100, peakTorque: 2370 /* N·m ≈ 1,750 lb-ft */, cdA: 9.5, crr: 0.0065,
  brakeMax: 0.4 /* g at full service brake (a loaded 80,000-lb rig needs ~300 ft from 60) */, jake: [0, 18000, 32000, 46000], airMax: 125, airCut: 60, maxSteer: 0.62,
});
/** Engine torque (N·m) at rpm, wide-open throttle: flat from 1,100 to 1,500, falling to the governor. */
export function torqueAt(rpm) { if (rpm < 600) return 0; if (rpm < 1100) return RIG.peakTorque * (0.55 + 0.45 * (rpm - 600) / 500); if (rpm <= 1500) return RIG.peakTorque; return Math.max(0, RIG.peakTorque * (1 - 0.55 * (rpm - 1500) / 600)); }
export class Truck {
  constructor(loadKg = 18000) {
    this.load = loadKg; this.x = 0; this.z = 0; this.hdg = 0; this.trailerHdg = 0; this.v = 0; this.steer = 0; this.gear = 1; this.rpm = RIG.idle; this.auto = true;
    this.air = RIG.airMax; this.jake = 0; this.park = false; this.fuelGal = 150; this.odo = 0; this.jackknifed = false; this.throttle = 0; this.brake = 0; this.shiftT = 0; this.offroad = 0;
  }
  get mass() { return RIG.tractorKg + RIG.trailerKg + this.load; }
  get hitch() { return wrap(this.hdg - this.trailerHdg); }
  place(x, z, hdg) { Object.assign(this, { x, z, hdg, trailerHdg: hdg, v: 0, gear: 1, rpm: RIG.idle, jackknifed: false }); }
  /** Where the trailer's rear doors are (forward = (sin h, cos h) in this model). */
  trailerRear() { const kx = this.x - Math.sin(this.hdg) * RIG.kingpinBack, kz = this.z - Math.cos(this.hdg) * RIG.kingpinBack; return { x: kx - Math.sin(this.trailerHdg) * RIG.trailerLen, z: kz - Math.cos(this.trailerHdg) * RIG.trailerLen, kx, kz }; }
  /** inp: { throttle 0..1, brake 0..1, steer −1..1, reverse (bool) } */
  step(dt, inp) {
    if (this.jackknifed) { this.v *= Math.pow(0.05, dt); return; }
    this.throttle = inp.throttle; this.brake = inp.brake;
    this.steer += (clamp(inp.steer, -1, 1) * RIG.maxSteer * (1 - clamp(Math.abs(this.v) / 40, 0, 0.75)) - this.steer) * Math.min(1, dt * 2.5);
    const dir = inp.reverse ? -1 : 1, ratio = (inp.reverse ? 11.6 : RIG.gears[this.gear - 1]) * RIG.finalDrive;
    // engine and gearbox: automated manual shifts with a torque interruption
    const wheelRpm = Math.abs(this.v) / RIG.tireR * 60 / (2 * Math.PI);
    this.rpm = clamp(Math.max(RIG.idle * (this.throttle > 0.05 && Math.abs(this.v) < 2 ? 1.3 : 1), wheelRpm * ratio), 0, RIG.governor + 100);
    if (this.auto && !inp.reverse && this.shiftT <= 0) {
      if (this.rpm > 1650 && this.gear < 10 && this.throttle > 0.2) { this.gear++; this.shiftT = 0.6; }
      else if ((this.rpm < 1050 && this.gear > 1) || (this.v < 1 && this.gear > 1)) { this.gear = Math.max(1, this.v < 1 ? 1 : this.gear - 1); this.shiftT = 0.4; }
    }
    this.shiftT -= dt;
    let force = this.shiftT > 0 || this.park ? 0 : torqueAt(Math.max(this.rpm, 900)) * this.throttle * ratio * 0.92 / RIG.tireR * (this.rpm >= RIG.governor ? 0 : 1);
    // air brakes: pressure builds the stopping force after a short lag; the compressor refills the tanks
    this.brakeApplied = (this.brakeApplied || 0) + ((this.air > RIG.airCut ? this.brake : 1) - (this.brakeApplied || 0)) * Math.min(1, dt * 3.5);
    if (this.brake > 0.05) this.air = Math.max(40, this.air - this.brake * dt * 4.5); else this.air = Math.min(RIG.airMax, this.air + dt * 6);
    const brakeF = this.brakeApplied * RIG.brakeMax * this.mass * G + (this.park ? this.mass * G * 0.6 : 0);
    const jakeF = this.throttle < 0.05 && this.rpm > 1100 ? RIG.jake[this.jake] : 0;
    const drag = 0.5 * 1.2 * RIG.cdA * this.v * this.v + RIG.crr * this.mass * G * (1 + this.offroad * 3) + jakeF;
    const sgn = Math.sign(this.v) || dir;
    let a = (dir * force - sgn * drag) / this.mass;
    const stopA = brakeF / this.mass;
    if (Math.abs(this.v) > 0.05) a -= Math.sign(this.v) * stopA; else if (Math.abs(dir * force) < brakeF + RIG.crr * this.mass * G) { a = 0; this.v = 0; }
    const v0 = this.v; this.v += a * dt; if (v0 !== 0 && Math.sign(this.v) !== Math.sign(v0) && Math.abs(dir * force) < 1) this.v = 0;
    // fuel: ~6.5 mpg loaded on the highway, more when it's working
    this.fuelGal = Math.max(0, this.fuelGal - (0.0005 + Math.max(0, force * this.v) / 3.6e7 * 0.95) * dt * 3.2);
    // kinematics: bicycle tractor, trailer swinging on the kingpin
    const yaw = this.v / RIG.wheelbase * Math.tan(this.steer);
    this.hdg = wrap(this.hdg + yaw * dt);
    this.x += Math.sin(this.hdg) * this.v * dt; this.z += Math.cos(this.hdg) * this.v * dt; this.odo += Math.abs(this.v) * dt;
    const rel = wrap(this.hdg - this.trailerHdg);
    this.trailerHdg = wrap(this.trailerHdg + (this.v / RIG.trailerAxleBack) * Math.sin(rel) * dt - (this.v / RIG.trailerAxleBack) * (RIG.kingpinBack - RIG.wheelbase) / RIG.wheelbase * 0 * dt);
    if (Math.abs(wrap(this.hdg - this.trailerHdg)) > 1.4) { this.jackknifed = true; this.v = 0; }
  }
  shift(d) { if (this.auto) return; this.gear = clamp(this.gear + d, 1, 10); this.shiftT = 0.35; }
  get mph() { return this.v * 2.23694; }
  get psi() { return Math.round(this.air); }
}
