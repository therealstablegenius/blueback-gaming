// Offline fictional apron fixture. Coordinates are scene metres in X/east,
// Y/up, Z/south. Sample positions are at pavement level.
const TAXI_PEAK_MPS = 4;
const FUEL_SECONDS = 30;
const PARK_SECONDS = 10;
const START_FUEL_FRACTION = 0.25;

export function createAirportServiceSim({origin, headingRadians, grade = 0}) {
  if (!origin || ![origin.x, origin.y, origin.z, headingRadians, grade].every(Number.isFinite)
      || Math.abs(grade) > 0.05) {
    throw new RangeError('Expected a finite fictional apron origin, heading and grade within 5%');
  }
  const {x, y, z} = origin;
  const east = Math.sin(headingRadians);
  const south = -Math.cos(headingRadians);
  const phases = [
    {name: 'TAXI_TO_FUEL', start: 0, end: 32},
    {name: 'FUELING', start: 32, end: 32, seconds: FUEL_SECONDS},
    {name: 'TAXI_TO_PARK', start: 32, end: 56},
    {name: 'PARKED', start: 56, end: 56, seconds: PARK_SECONDS},
    {name: 'TAXI_TO_HANGAR', start: 56, end: 72},
  ];
  let completionSeconds = 0;
  for (const phase of phases) {
    // Smoothstep reaches 1.5 times the mean speed, then stops at each stand.
    phase.seconds ??= 1.5 * (phase.end - phase.start) / TAXI_PEAK_MPS;
    phase.startSeconds = completionSeconds;
    completionSeconds += phase.seconds;
    phase.endSeconds = completionSeconds;
  }

  function sample(elapsedSeconds) {
    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
      throw new RangeError('Expected finite nonnegative simulation time');
    }
    const phase = phases.find(segment => elapsedSeconds < segment.endSeconds);
    const progress = phase ? (elapsedSeconds - phase.startSeconds) / phase.seconds : 1;
    const length = phase ? phase.end - phase.start : 0;
    const distance = phase
      ? phase.start + length * progress ** 2 * (3 - 2 * progress)
      : phases.at(-1).end;
    const speedMps = phase ? length * 6 * progress * (1 - progress) / phase.seconds : 0;
    const fueling = phases[1];
    const fuelProgress = Math.min(1, Math.max(0, (elapsedSeconds - fueling.startSeconds) / fueling.seconds));
    return {
      source: 'SIM',
      phase: phase?.name ?? 'HANGARED',
      x: x + east * distance,
      y: y + grade * distance,
      z: z + south * distance,
      headingRadians,
      speedMps,
      fuelFraction: START_FUEL_FRACTION + (1 - START_FUEL_FRACTION) * fuelProgress,
    };
  }

  return Object.freeze({sample, completionSeconds});
}
