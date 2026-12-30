// Offline fictional apron fixture. Coordinates are scene metres in X/east,
// Y/up, Z/south. Sample positions are at pavement level.
const TAXI_PEAK_MPS = 4;
const FUEL_SECONDS = 30;
const PARK_SECONDS = 10;
const START_FUEL_FRACTION = 0.25;

// Original fictional tricycle gear dimensions in metres. Fore/aft offsets
// are relative to the existing pavement-level sample point.
const WHEELS = [
  {name: 'nose', forward: 2.3, right: 0, radius: 0.26},
  {name: 'left-main', forward: -0.7, right: -1.15, radius: 0.36},
  {name: 'right-main', forward: -0.7, right: 1.15, radius: 0.36},
];

export function createAirportServiceSim({origin, headingRadians, grade = 0, crossfall = 0}) {
  if (!origin || ![origin.x, origin.y, origin.z, headingRadians, grade, crossfall].every(Number.isFinite)
      || Math.hypot(grade, crossfall) > 0.05) {
    throw new RangeError('Expected a finite fictional apron origin, heading and slope within 5%');
  }
  const {x, y, z} = origin;
  const east = Math.sin(headingRadians);
  const south = -Math.cos(headingRadians);
  const pitchRadians = Math.atan(grade);
  const cosPitch = Math.cos(pitchRadians);
  const sinPitch = Math.sin(pitchRadians);
  const tangent = {x: east * cosPitch, y: sinPitch, z: south * cosPitch};
  const flatRight = {x: -south, z: east};
  const normal = {x: -east * sinPitch, y: cosPitch, z: -south * sinPitch};
  const right = {x: flatRight.x, y: 0, z: flatRight.z};
  if (crossfall !== 0) {
    // The plane rises with along-track grade and rightward crossfall.
    // Cross the unit travel tangent with the unit plane normal so the
    // wheel track stays perpendicular to travel on a compound slope.
    const scale = 1 / Math.hypot(1, grade, crossfall);
    normal.x = (-east * grade - flatRight.x * crossfall) * scale;
    normal.y = scale;
    normal.z = (-south * grade - flatRight.z * crossfall) * scale;
    right.x = tangent.y * normal.z - tangent.z * normal.y;
    right.y = tangent.z * normal.x - tangent.x * normal.z;
    right.z = tangent.x * normal.y - tangent.y * normal.x;
  }
  const bankRadians = Math.atan2(right.y, Math.hypot(right.x, right.z));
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
    const pavement = {x: x + east * distance, y: y + grade * distance, z: z + south * distance};
    const travelMetres = distance / cosPitch;
    const wheels = WHEELS.map(wheel => {
      const contact = {
        x: pavement.x + tangent.x * wheel.forward + right.x * wheel.right,
        y: pavement.y + tangent.y * wheel.forward + right.y * wheel.right,
        z: pavement.z + tangent.z * wheel.forward + right.z * wheel.right,
      };
      return {
        name: wheel.name,
        radius: wheel.radius,
        contact,
        center: {
          x: contact.x + normal.x * wheel.radius,
          y: contact.y + normal.y * wheel.radius,
          z: contact.z + normal.z * wheel.radius,
        },
        rollRadians: travelMetres / wheel.radius,
      };
    });
    return {
      source: 'SIM',
      phase: phase?.name ?? 'HANGARED',
      ...pavement,
      headingRadians,
      pitchRadians,
      bankRadians,
      wheels,
      speedMps,
      fuelFraction: START_FUEL_FRACTION + (1 - START_FUEL_FRACTION) * fuelProgress,
    };
  }

  return Object.freeze({sample, completionSeconds});
}
