// Truth Logistics — the depot's 24-hour clock [BUILD-COMPLETED,
// 2026-12-28, from Howard's approved tweaks].
//
// Howard's tweak (1): "Depots run a 24-hour clock with visible shift
// changes (day crew parks, night crew hooks and rolls; pre-dawn
// line-haul departures); dispatch office window is a walk-up place,
// the freight board is a place before it's a screen."
//
// This module is the clock itself — pure, no DOM, no Three.js. The
// world layer (kc-truth-logistics.js) reads it to bias the fleet
// sim's dwell (pre-dawn wave), to swap the parked-yard population at
// shift change, and to light the dispatch office. All times are
// America/Chicago, the house clock (the radio station's rule too).
//
// Shifts: DAY crew 06:00-18:00 CT, NIGHT crew 18:00-06:00 CT.
// Pre-dawn line-haul wave: 04:30-05:30 CT — dwell counts down faster,
// so the yard empties toward the interstates before dawn, the way a
// real line-haul board runs.

export const SHIFTS = Object.freeze([
  Object.freeze({ id: 'day', label: 'Day crew', fromMin: 360, toMin: 1080 }),
  Object.freeze({ id: 'night', label: 'Night crew', fromMin: 1080, toMin: 360 }),
]);

const ctParts = (date) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour12: false, hour: '2-digit', minute: '2-digit' });
  const parts = Object.fromEntries(f.formatToParts(date).map((p) => [p.type, p.value]));
  return { hour: Number(parts.hour) % 24, minute: Number(parts.minute) };
};

/** Minutes since midnight CT for a Date. */
export const ctMinutes = (date) => { const { hour, minute } = ctParts(date); return hour * 60 + minute; };

/** Which crew is on, and how long until they hand over. */
export function depotShiftAt(date) {
  const m = ctMinutes(date);
  const day = m >= 360 && m < 1080;
  return Object.freeze({
    shift: day ? 'day' : 'night',
    label: day ? 'Day crew' : 'Night crew',
    minutesToChange: day ? 1080 - m : (m < 360 ? 360 - m : 1440 - m + 360),
    minuteOfDay: m,
  });
}

/** True inside the pre-dawn line-haul departure wave (04:30-05:30 CT). */
export const isPredawnWave = (date) => { const m = ctMinutes(date); return m >= 270 && m < 330; };

/**
 * Dwell countdown rate for the fleet sim at this hour. >1 burns dwell
 * faster (units dispatch sooner): the pre-dawn wave runs at 2.2x, the
 * evening sort at 1.25x, the small hours at 0.8x (the yard rests).
 */
export function dwellRate(date) {
  const m = ctMinutes(date);
  if (m >= 270 && m < 330) return 2.2;   // pre-dawn line-haul wave
  if (m >= 1020 && m < 1200) return 1.25; // evening sort, 17:00-20:00
  if (m >= 60 && m < 270) return 0.8;    // small hours
  return 1.0;
}

/**
 * Shift-change events between two successive clock reads, for the
 * layer's say()/board updates: [] or ['day-crew-on'] / ['night-crew-on'].
 */
export function shiftChanges(prevDate, nextDate) {
  const a = depotShiftAt(prevDate).shift, b = depotShiftAt(nextDate).shift;
  if (a === b) return [];
  return [b === 'day' ? 'day-crew-on' : 'night-crew-on'];
}

/** Human line for the desk: "Night crew on the yard · change at 06:00 CT". */
export function clockLine(date) {
  const s = depotShiftAt(date);
  const change = s.shift === 'day' ? '18:00' : '06:00';
  return `${s.label} on the yard · change at ${change} CT${isPredawnWave(date) ? ' · pre-dawn line-haul wave rolling' : ''}`;
}
