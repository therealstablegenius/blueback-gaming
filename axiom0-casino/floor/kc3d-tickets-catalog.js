// KC3D TICKETED EXPERIENCES — THE CATALOG.
// Presented by the AFROSPHERE CHAMBER OF COMMERCE — the Chamber is the
// storefront, seller and host of every experience in this catalog and of
// the simulator experiences across the Blueback universe (Howard,
// 2026-12-26). The games are Blueback's; the door, the calendar and the
// welcome are the Chamber's.
//
// Howard, 2026-12-26: "sell tickets to everything we can — municipal ride
// alongs, truck driving classes that are real people driving in our universe
// remotely interacting with our citizens."
//
// This module is the honest menu: every experience in the Blueback universe
// that can carry a real-world guest today or with named work, what the guest
// actually does, which systems already in the repo it rides, and — stated
// plainly on every entry — what is still missing before a guest can be
// seated. An entry with no gaps would be a lie; every entry has at least
// the session layer (see kc3d-remote-drive.js) between it and a live guest.
//
// NO PRICES LIVE HERE. Pricing is Howard's decision and sales are gated
// shut in kc3d-tickets.js (GATE_CLOSED until he opens them). There are no
// price, cost or payment fields anywhere in this catalog, by design, and
// the test suite scans for them.
//
// The citizens a guest meets are the city's semi-souls: statistical
// profiles with wake-on-talk dialogue (kc-souls.js). They are characters
// in a game — not real people, and nothing here claims otherwise.
import { DISTRICTS } from './kc-grid.js';

/** The storefront: who sells and hosts every experience in this catalog. */
export const STOREFRONT = Object.freeze({
  name: 'Afrosphere Chamber of Commerce',
  role: 'Storefront, seller and host of the ticketed experiences and the simulator experiences',
  presents: 'The Chamber presents: municipal ride-alongs, remote-driver classes, river runs, helm school, and the simulator experiences of the Blueback universe.',
});

/** The systems an experience may honestly claim to ride. */
export const KNOWN_SYSTEMS = Object.freeze([
  'kc3d-works',        // city works yard loop (kc3d-works.js over simkit-dump)
  'kc3d-swim',         // rec centre swim season (kc3d-swim.js over simkit-swim)
  'kc3d-court',        // courthouse case arcs (kc3d-court.js)
  'kc3d-barber',       // The Chair on Troost shop day (kc3d-barber.js over simkit-barber)
  'kc3d-standing',     // citizen standing journal (kc3d-standing.js)
  'kc3d-citizen-link', // one citizenry registry + write-back (kc3d-citizen-link.js)
  'kc-souls',          // semi-soul profiles + wake-on-talk lines (kc-souls.js)
  'river-helm',        // River Run Helm View + SimKit axis helm (riverboat/)
  'simkit-rig',        // RigRegistry rig manifests (simkit-rig.js / simkit-core.js)
  'simkit-dynamics',   // yard/flight classroom kinematics (simkit-dynamics.js)
  'fixed-step',        // SimKit fixedStepper at CONFIG.fixedDt (simkit-core.js)
  'eventbus',          // SimKit EventBus (simkit-core.js)
  'telemetry',         // SimKit Telemetry, schema blueback-simkit-1 (simkit-core.js)
  'report-cards',      // job report cards (kc3d-report.js)
  'pairing',           // fleet pairing flow (src/machine.ts pairNode)
  'kc-tour',           // the history bus: src/tour-core.mjs + tour-hub, kc-tour-lines.js, kc-tour-data.js
]);

const E = (e) => Object.freeze({ ...e, rides: Object.freeze([...e.rides]), gaps: Object.freeze([...e.gaps]) });

export const TICKET_CATALOG = Object.freeze([
  E({
    id: 'works-ride-along',
    name: 'Ride the Route — City Works Ride-Along',
    format: 'ride-along',
    where: { system: 'kc3d-works', place: 'City Works Yard, W 9th St — out over real streets to the job sites', district: 'west-bottoms' },
    durationMin: 30, capacity: 2,
    party: 'A citizen crew (driver + spotter) drawn through the Citizen Link, plus the host',
    guestDoes: 'Takes the second seat in the cab for one full works run: watches the load planned and graded before the truck rolls, rides the route the crew chooses across the city\'s real streets, sees the site window and the site rules judge the job, and signs the run\'s report card at the end.',
    rides: ['kc3d-works', 'kc3d-citizen-link', 'kc3d-standing', 'report-cards', 'telemetry'],
    supports: 'The works loop is complete in source: planLoad grading, route choice over real streets setting the arrival hour, DumpWeek wear → inspection defects → holds → maintenance, citizen crew mustered through the link, standing paid in the district served, and a report card per week.',
    gaps: [
      'KC3D is single-player today: the guest seat is a session-layer seat (kc3d-remote-drive.js) — no second live viewpoint is rendered yet.',
      'No live transport between a guest\'s browser and a running city session is built yet; the session model and its harness exist, the channel does not.',
      'No booking front door: the calendar and hold book exist in kc3d-tickets.js, no page presents them.',
    ],
  }),
  E({
    id: 'rec-ride-along',
    name: 'Deck Chair — Rec Centre Session Ride-Along',
    format: 'ride-along',
    where: { system: 'kc3d-swim', place: 'The Rec on Swope, Swope Pkwy', district: 'blue-hills' },
    durationMin: 40, capacity: 4,
    party: 'The rec guard, a session of citizen swimmers, plus the host',
    guestDoes: 'Stands the deck for one full swim session: helps work the five-point safety checklist as the deck is actually found — cover cannot be ticked until the guard is called to the chair — watches the session run, and sees how a missed critical check ends the session on the deck and is credited as a save, not a failure.',
    rides: ['kc3d-swim', 'kc3d-citizen-link', 'kc3d-standing', 'report-cards', 'telemetry'],
    supports: 'The swim season loop is complete in source: session planning, the five-point checklist with the honest-cover rule, progression by consistency streaks, deck-end credited +2 standing, season report card.',
    gaps: [
      'The guest\'s own checklist input surface is not built — today the checklist is worked by the host\'s seat only.',
      'Session layer and live transport are not built (shared gap, see works-ride-along).',
      'No booking front door (shared gap).',
    ],
  }),
  E({
    id: 'courthouse-day',
    name: 'A Day at the Courthouse — Gallery Seat',
    format: 'ride-along',
    where: { system: 'kc3d-court', place: 'The courthouse, downtown', district: 'city-hall' },
    durationMin: 45, capacity: 6,
    party: 'A panel drawn from the citizenry — defendant, witnesses, six jurors — plus the host',
    guestDoes: 'Sits in the gallery for one complete case: intake, evidence, testimony weighed by each witness\'s credibility, closing — and an outcome computed from the record the room actually built, not a script. Afterwards the panel\'s verdict writes back to the citizens\' memories, and the guest joins the deliberation debrief.',
    rides: ['kc3d-court', 'kc3d-citizen-link', 'kc-souls', 'kc3d-standing', 'report-cards'],
    supports: 'Three full case arcs run in source (Fence on Montgall, Lease on Troost, Corner Store Contract), panels are drawn deterministically from real citizen profiles, testimony is credibility-weighted, outcomes write back to MemoryBook + home-district standing and surface in the citizens\' later dialogue.',
    gaps: [
      'Only three cases are written. A ticketed calendar needs a deeper bench; the SimKit law decks and the 96-case Law Library (court-law-cases.js) are material, not yet arcs.',
      'The gallery seat is a session-layer seat; session layer and live transport are not built (shared gap).',
      'No booking front door (shared gap).',
    ],
  }),
  E({
    id: 'remote-rig-class',
    name: 'Remote Rig Class — Instructor Session',
    format: 'remote-drive',
    where: { system: 'simkit-dynamics', place: 'The works yard training ground and a class route over the city\'s streets', district: 'west-bottoms' },
    durationMin: 45, capacity: 1,
    party: 'The guest drives; an instructor (the host) rides with the cut switch; citizens wait at the stops',
    guestDoes: 'Pairs in from home with a one-time code, the way the cabinets pair, and takes the wheel of a works rig — a single 53 ft dry van from the RigRegistry — live in the universe. Drives a set route with stops. At the stops the citizens hail the rig and talk to the driver (wake-on-talk: their scripted lines, marked as scripted), and they react to how the rig is driven — a smooth stop earns the driver standing in that district; a rough one costs. The instructor can cut the session at any moment. The class closes with a report card: stops held or missed, articulation, collisions, and the standing the driver earned.',
    rides: ['pairing', 'simkit-rig', 'simkit-dynamics', 'fixed-step', 'eventbus', 'kc-souls', 'kc3d-citizen-link', 'kc3d-standing', 'report-cards', 'telemetry'],
    supports: 'The pairing flow exists server-side for the fleet (pairNode: browser-kind same-origin check, per-source 30/min and global 300/min attempt limits, 10-minute codes, hashed tokens). The yard rig model (yardStart/yardStep) carries articulation, collision and stop rules; fixedStepper steps it deterministically at 60 Hz; the session model in kc3d-remote-drive.js (pairing desk, input path, citizen encounters, host cut, debrief) is built and harness-tested in source.',
    gaps: [
      'No live transport yet: the channel between the guest\'s browser and the city host, riding the pairing stack, is designed in kc3d-remote-drive.js but not built into the Worker.',
      'The rig drives the bounded yard model today. Running it on live KC3D streets among kc-traffic is integration work not yet done; the class route is honest about which ground it covers.',
      'Citizen dialogue at the stops is the scripted wake-on-talk set, labelled scripted. No live-model dialogue is connected, and none will be faked.',
      'The instructor/host console page is not built; the host cut exists in the session model, not yet on a screen.',
      'This is a driving class inside a game universe, on a classroom handling model — not driver training, not CDL preparation, and it must never be sold as either.',
    ],
  }),
  E({
    id: 'remote-rig-free-drive',
    name: 'Remote Rig — Open Yard Free Drive',
    format: 'remote-drive',
    where: { system: 'simkit-dynamics', place: 'The works yard training ground', district: 'west-bottoms' },
    durationMin: 30, capacity: 1,
    party: 'The guest drives alone; citizens spectate from the yard fence and the stops',
    guestDoes: 'Pairs in and takes the rig without an instructor: free driving on the yard ground, citizens reacting to the driving, the yard\'s own limits (articulation, boundary) ending the run when they are crossed. Stricter automatic cut rules stand in for the instructor — input silence, articulation limit or yard boundary ends the session and the report card explains why.',
    rides: ['pairing', 'simkit-rig', 'simkit-dynamics', 'fixed-step', 'eventbus', 'kc-souls', 'kc3d-citizen-link', 'kc3d-standing', 'report-cards', 'telemetry'],
    supports: 'Same stack as the instructor class; the auto-cut rules (silence, articulation, boundary) are implemented in the session model and exercised by its harness.',
    gaps: [
      'No live transport yet (shared gap with remote-rig-class).',
      'Unsupervised format: the auto-cut rules are proven in the harness, not yet in a live session — this format should open after the instructor class has run live, not before.',
      'Yard ground only: no street running until the kc-traffic integration lands (shared gap).',
      'Classroom handling model — not driver training, never CDL preparation.',
    ],
  }),
  E({
    id: 'river-passenger',
    name: 'River Run — Passenger Run',
    format: 'ride-along',
    where: { system: 'river-helm', place: 'The Blueback Runner, out of the riverfront', district: 'river-market' },
    durationMin: 30, capacity: 4,
    party: 'The captain (host) at the helm; citizens along the banks and at the dock',
    guestDoes: 'Rides as a passenger on a full Helm View run: the pre-sail checklist at the dock, cast off, the river legs through the photoreal plates, citizens at the dock seeing the boat off and meeting it back. The guest watches a real helm worked — the lever is the target and the boat answers through the SimKit axis model, spooling up instead of snapping.',
    rides: ['river-helm', 'simkit-rig', 'telemetry'],
    supports: 'Helm View is complete in source on main: the full riverboat/ build, 8 photoreal plates verified 10/10, the axis helm adapter, the 8-station pre-sail checklist, and a practice-log export.',
    gaps: [
      'Helm View itself has not had its live Release Cue pass yet (release schedule Wave 1.2) — no tickets can ride a game that is not live.',
      'The passenger seat is a session-layer seat; session layer and live transport are not built (shared gap).',
      'No booking front door (shared gap).',
    ],
  }),
  E({
    id: 'river-helm-school',
    name: 'Helm School — Hands on the Lever',
    format: 'remote-drive',
    where: { system: 'river-helm', place: 'The Blueback Runner, dock to open water', district: 'river-market' },
    durationMin: 45, capacity: 1,
    party: 'The guest at the helm; an instructor (the host) alongside with the cut; dock citizens at cast-off',
    guestDoes: 'Works the 8-station pre-sail checklist first — fuel, chart, lines, hazards, barges, patrol, weather, cast-off — then takes the lever with the SimKit axis helm: throttle and rudder as smoothed axes, so the boat spools and answers like a helm, not a switch. The instructor can cut the axes at any moment. Closes with the helm practice log as the record of the lesson.',
    rides: ['river-helm', 'simkit-rig', 'fixed-step', 'pairing', 'telemetry'],
    supports: 'The axis helm adapter is built and harness-tested (spool lag, smoothed rudder, cut on stop/dock/grounding/fuel-out); the pre-sail checklist deck runs on ScenarioEngine; the boat is a registered rig (\'river-run-boat\') in the shared RigRegistry.',
    gaps: [
      'Session layer and live transport are not built (shared gap) — the guest\'s lever is not yet connected to a live boat.',
      'Helm View has not had its live Release Cue pass yet (shared gap with river-passenger).',
      'The helm exports a practice log today, not a graded report card — a school format deserves the card; that grading is not built.',
      'Classroom handling model only — not boat handling instruction for real water, and never to be sold as such.',
    ],
  }),
  E({
    id: 'barber-chair-guest',
    name: 'In the Chair — Guest Spot at The Chair on Troost',
    format: 'chair-guest',
    where: { system: 'kc3d-barber', place: 'The Chair on Troost, Troost Ave at E 35th St', district: '35th-prospect' },
    durationMin: 25, capacity: 1,
    party: 'The shop\'s citizens — barber, the chairs around, the walk-ins — plus the host',
    guestDoes: 'Takes the client chair inside a running shop day: the consultation first (the guest names the style they want; the shop reads it the way it reads every client — says versus wants), then the full service in the chair while the shop day runs around them, citizens in the other chairs, the queue moving. The grade the service earns and the standing it writes on Troost land on the shop\'s report card with the guest\'s name on the appointment line.',
    rides: ['kc3d-barber', 'kc3d-citizen-link', 'kc3d-standing', 'report-cards', 'telemetry'],
    supports: 'The ShopDay loop is complete in source: queue of citizen clients, consultation read (a misread caps the grade), the full chair workflow (fullServicePlan/performCut), grades, walkouts, play-money shop economics labelled as such, standing and per-client memories written back.',
    gaps: [
      'The guest consultation input — the guest naming their own style in their own words — is not built; today the consultation is read from citizen profiles.',
      'The guest chair is a session-layer seat; session layer and live transport are not built (shared gap).',
      'No booking front door (shared gap).',
    ],
  }),
  E({
    id: 'history-tour',
    name: 'The History Tour — Kansas City, Told From Inside',
    format: 'guided-tour',
    where: { system: 'kc-tour', place: 'The Starliner loop — 13 landmark stops across the city, out and back', district: 'city-hall' },
    durationMin: 90, capacity: 25,
    party: 'A citizen guide drawn through the Citizen Link, fellow riders, and citizens met at the stops',
    guestDoes: 'Rides the city\'s history loop from inside the universe: Union Station and the Liberty Memorial, The Scout, Westport and the trails, the Plaza told whole — both of its truths — the Paseo YMCA where the Negro National League was founded, 18th & Vine and the jazz, Arthur Bryant\'s and the burnt-end line, Cliff Drive, Corinthian Hall, the River Market where the town began, City Hall, and the Folly. A citizen guide hosts the ride, citizens at the stops add their own lines, and the deep bench behind the loop is Howard\'s own list of 100 historic sites in ten themes — frontier and river, the border war, Black history and Vine, jazz, the stockyards, the Pendergast era — the material for themed editions of the tour.',
    rides: ['kc-tour', 'kc3d-citizen-link', 'kc-souls', 'kc3d-standing', 'telemetry'],
    supports: 'The tour already runs in the universe: an hourly bus on a real-street route with one timetable every screen agrees on (src/tour-core.mjs, ridden server-side by src/tour-hub.ts), 13 narrated stops written for the loop, 25 seats, and a 100-site themed history list with coordinates for most sites (kc-tour-data.js). Guests already book it inside the game in play credits (kc-tour-book.js).',
    gaps: [
      'Narration copy is Howard\'s to approve: the stop lines exist and are recorded, but new or changed narrated-stop copy needs his approval before it is sold, and nothing in this catalog rewrites his lines.',
      'The current tour script carries a campaign segment — a run for office and its paid-for line. A Chamber ticketed product cannot carry campaign content, full stop: the Chamber edition needs that segment cut, and the cut is Howard\'s decision, not made here.',
      'The citizen guide is not wired yet: today\'s voice on the bus is the recorded narration. Seating a citizen guide through the Citizen Link, and citizens greeting the bus at stops, is new wiring on the tour loop.',
      'The Chamber door is not connected to the bus: today\'s booking is play credits in the browser; the calendar, hold book and waitlist in kc3d-tickets.js are the real-world door and do not yet speak to the tour\'s own booking.',
      'Part of the 100-site list is unplaced — sites with no coordinates yet stay in the book but cannot be sold as stops until they are on the map.',
      'A guest riding from home needs the session layer and live transport (shared gap); today the bus can only be ridden from inside the game.',
    ],
  }),
]);

export const catalogEntry = (id) => TICKET_CATALOG.find((e) => e.id === id) || null;

/**
 * Catalog integrity: every entry complete, every claimed system real,
 * every district on the map, no money-shaped fields anywhere. Returns a
 * list of problems; an empty list is the only acceptable answer.
 */
export function validateCatalog(catalog = TICKET_CATALOG) {
  const problems = [];
  const ids = new Set(), districts = new Set(DISTRICTS.map((d) => d.id));
  const moneyKey = /price|cost|amount|fee|payment|card|usd|dollar/i;
  const scan = (o, path) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (moneyKey.test(k)) problems.push(`${path}.${k}: money-shaped field in the catalog`);
      scan(v, `${path}.${k}`);
    }
  };
  for (const e of catalog) {
    scan(e, e.id || '?');
    if (!e.id || ids.has(e.id)) problems.push(`${e.id || '?'}: missing or duplicate id`);
    ids.add(e.id);
    for (const f of ['name', 'format', 'guestDoes', 'supports']) if (!e[f] || typeof e[f] !== 'string') problems.push(`${e.id}: missing ${f}`);
    if (!e.where || !e.where.system || !e.where.place) problems.push(`${e.id}: incomplete where`);
    if (!districts.has(e.where && e.where.district)) problems.push(`${e.id}: district not on the map: ${e.where && e.where.district}`);
    if (!Number.isFinite(e.durationMin) || e.durationMin < 10 || e.durationMin > 120) problems.push(`${e.id}: duration out of bounds`);
    if (!Number.isInteger(e.capacity) || e.capacity < 1 || e.capacity > 40) problems.push(`${e.id}: capacity out of bounds`);
    if (!Array.isArray(e.rides) || !e.rides.length) problems.push(`${e.id}: rides nothing`);
    for (const r of e.rides || []) if (!KNOWN_SYSTEMS.includes(r)) problems.push(`${e.id}: rides unknown system ${r}`);
    if (!Array.isArray(e.gaps) || !e.gaps.length) problems.push(`${e.id}: no gaps named — an entry with no gaps would be a lie`);
  }
  return problems;
}
