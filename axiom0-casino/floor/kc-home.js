/**
 * Daily living at home for the 50,000. Each resident has six stable preferences from their number (orderliness,
 * sociability, cooking interest, frugality, late chronotype, creativity: made-up game settings, not psychology) and a
 * home with needs that routines change: sleep restores energy, a shower restores hygiene, cooking turns a pantry portion
 * into a meal, eating uses the meal and eases hunger, cleaning, relaxing and a hobby raise cleanliness and comfort,
 * calling a friend eases loneliness, and a budget review reads their savings without moving any money.
 * A suggestion you make while they are out waits until they are home. Nobody is pulled home or out of work by a visit.
 */
import { soul, roll, whereNow } from './kc-souls.js';

export const TRAITS = ['orderliness', 'sociability', 'cooking', 'frugality', 'late', 'creativity'];
export const traits = (id) => Object.fromEntries(TRAITS.map((t, i) => [t, Math.round(roll(id * 7919 + 17, 80 + i) * 100)]));
export const ROUTINES = {
  sleep: { at: 'bed', label: 'Sleeping', mins: 60 }, shower: { at: 'shower', label: 'Showering', mins: 15 }, cook: { at: 'kitchen', label: 'Cooking', mins: 30 },
  eat: { at: 'table', label: 'Eating', mins: 20 }, clean: { at: 'supplies', label: 'Cleaning', mins: 25 }, relax: { at: 'sofa', label: 'Relaxing', mins: 30 },
  call: { at: 'phone', label: 'Calling a friend', mins: 15 }, budget: { at: 'desk', label: 'Reviewing the budget', mins: 15 }, hobby: { at: 'desk', label: 'Working on a hobby', mins: 40 },
};
const clamp = (v) => Math.max(0, Math.min(100, v));
/** A home's starting state: same for everyone who looks. */
export const fresh = (id) => ({ energy: 70, hygiene: 60, hunger: 35, clean: 50, comfort: 55, social: 50, pantry: 3, meals: 0, routine: 'idle', left: 0, queue: [], target: null });

/** What they pick to do next, given their needs and their preferences. Orderly people shower and clean sooner. */
export function choose(id, h, hour) {
  const t = traits(id), late = t.late / 100, bed = 22 + late * 2.5;
  if ((hour >= bed % 24 || hour < 6 + late * 2) && h.energy < 85) return 'sleep';
  if (h.energy < 18) return 'sleep';
  if (h.hunger > 60) return h.meals > 0 ? 'eat' : h.pantry > 0 ? 'cook' : 'relax';
  if (h.hygiene < 40 + t.orderliness * 0.35) return 'shower';
  if (h.clean < 30 + t.orderliness * 0.4) return 'clean';
  if (h.social < 20 + t.sociability * 0.4) return 'call';
  if (t.frugality > 70 && Math.floor(hour) % 6 === 0) return 'budget';
  if (h.comfort < 50) return t.creativity > 55 ? 'hobby' : 'relax';
  return h.hunger > 40 && h.pantry > 0 && t.cooking > 60 ? 'cook' : 'relax';
}
/** Finish a routine: what it changes. Returns a line for the record. */
export function finish(id, h, r, wallet = null) {
  const t = traits(id);
  if (r === 'sleep') h.energy = clamp(h.energy + 30);
  else if (r === 'shower') h.hygiene = clamp(h.hygiene + 55);
  else if (r === 'cook') { if (h.pantry <= 0) return 'Wanted to cook, but the pantry was empty.'; h.pantry--; h.meals++; }
  else if (r === 'eat') { if (h.meals <= 0) return 'Nothing cooked to eat.'; h.meals--; h.hunger = clamp(h.hunger - 55); }
  else if (r === 'clean') h.clean = clamp(h.clean + 45);
  else if (r === 'relax' || r === 'hobby') h.comfort = clamp(h.comfort + (r === 'hobby' ? 30 : 22));
  else if (r === 'call') h.social = clamp(h.social + 40);
  else if (r === 'budget' && wallet !== null) { h.target = Math.round(wallet * (0.1 + t.frugality / 500)); return `Looked over the budget: $${wallet.toLocaleString()} saved, aiming to put away $${h.target.toLocaleString()}.`; }
  return { cook: 'Cooked a meal.', eat: 'Ate a home-cooked meal.', shower: 'Took a shower.', clean: 'Cleaned the house.', call: 'Called a friend.', hobby: 'Spent time on a hobby.', relax: 'Put their feet up.', sleep: 'Slept.' }[r] || '';
}
/** How long a routine takes them. People who like to cook take their time with it. */
export const minutes = (id, r) => r === 'cook' ? Math.round(18 + traits(id).cooking / 3) : ROUTINES[r].mins;

/** Run one home forward. hour: game hour now; home: is the resident home (from their day). */
export function live(id, h, mins, hour, wallet = null, note = () => {}) {
  h.energy = clamp(h.energy - mins * 0.05); h.hunger = clamp(h.hunger + mins * 0.06); h.hygiene = clamp(h.hygiene - mins * 0.03); h.clean = clamp(h.clean - mins * 0.01); h.social = clamp(h.social - mins * 0.02); h.comfort = clamp(h.comfort - mins * 0.015);
  if (Math.floor(hour) === 8 && h.pantry < 2) h.pantry = 3; // the week's groceries, a toy model: one restock a day
  const now = whereNow(soul(id), hour), home = now === 'home' || now === 'asleep';
  if (!home) { if (h.routine !== 'idle' && h.routine !== 'away') h.routine = 'away'; else if (h.routine === 'idle') h.routine = 'away'; return h; }
  if (h.routine === 'away') h.routine = 'idle';
  if (h.routine === 'idle') { const r = h.queue.shift() || (now === 'asleep' ? 'sleep' : choose(id, h, hour)); h.routine = r; h.left = minutes(id, r); }
  h.left -= mins; if (h.left <= 0) { const line = finish(id, h, h.routine, wallet); if (line) note(line, h.routine); h.routine = 'idle'; }
  return h;
}
