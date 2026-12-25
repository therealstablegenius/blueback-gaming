// Only game IDs and choices survive a reload. Never accept prose from a save.
import { CHAPTERS, getChapter } from './catalog.js';
import { HAUNTINGS } from './hauntings.js';

export function readMemory(raw) {
  if (!Number.isInteger(raw?.id) || !Number.isInteger(raw?.index) ||
      !getChapter(raw.id)?.clues[raw.index] || !['release','remember'].includes(raw.choice)) return null;
  return {id:raw.id, index:raw.index, choice:raw.choice, falseMemory:raw.falseMemory===true};
}
export function rememberRun(run) {
  if (run.phase !== 'complete') return null;
  return readMemory({id:run.chapter.id, index:run.chapter.clues.indexOf(run.clues[0]),
    choice:run.choice, falseMemory:run.falseMemory});
}
export function echoFor(memory) {
  if (!memory) return '';
  const previous=getChapter(memory.id), item=previous.clues[memory.index];
  if (memory.falseMemory) return 'The glove box holds two copies of “'+item+'.” The one you remember is marked REPLICA.';
  return memory.choice==='remember'
    ? 'You kept “'+item+'.” It’s on the passenger seat, buckled in. The belt is pulled tight.'
    : 'You let go of “'+item+'.” In the mirror you see yourself walking back for it.';
}
const depositions = [
  'You hear yourself swear you drove home empty-handed. Which piece of evidence did you actually pick up?',
  'A factory clerk opens your file. One of these was in your hands tonight. Which one?',
  'Both items bear your fingerprints. Which one did you collect on this drive?',
  'There are two versions of this trip. Which item was in the one you lived through?',
  'A small voice says you took something home. Which of these did you find?',
  'The baggage belt brings two items around. Which one came from your drive?',
  'The judges hold up two exhibits. Which one did you pick up on the road?',
  'Your other self remembers a different road. Which of these did you collect here?',
  'The museum has kept two exhibits. Which did you recover on this drive?'
];
const right = [
  'The tape keeps playing. You hear yourself ask to be put back in the trunk.',
  'The clerk folds your answer into a little key. It fits between your teeth.',
  'The owner before you nods. A moment later your head nods too.',
  'The other version of you is still answering.',
  'The voice says, “Good.” You remember teaching it that word.',
  'A machine punches your answer into the palm of the next driver.',
  'All nine judges turn to see who whispered it to you.',
  'Behind the glass, the other you has begun to cry.',
  'The curator takes a step back. He had assumed you were part of the exhibit.'
];
const wrong = [
  'You remember the wrong thing. Something in the back seat exhales in relief.',
  'The clerk closes the file. “That’s two of you now.”',
  'A stranger’s memory settles in. You know exactly how his mother smelled.',
  'From the other road you hear a key turn in your front door.',
  '“That was mine,” the voice says. It sounds delighted.',
  'The machine accepts your answer. It begins printing a different childhood.',
  'The judges call you by another name. You answer without thinking.',
  'Somewhere in the city a stranger remembers your first kiss.',
  'The curator changes the label on the glass. Now it has your name.'
];
export function testimony(run) {
  const slot=run.chapter.series-1;
  const real=run.clues[0];
  if (!real) return null;
  const prior=run.memory && getChapter(run.memory.id).clues[run.memory.index];
  // The decoy must never be a legitimate pickup on this route.
  const decoy=prior && !run.chapter.clues.includes(prior) ? prior :
    CHAPTERS[(run.chapter.id+26)%81].clues.find(c=>!run.chapter.clues.includes(c));
  const choices=[real,decoy];
  if ((run.chapter.id+run.route.routeNumber+run.objects.find(o=>o.kind==='clue').lane)%2) choices.reverse();
  return {prompt:depositions[slot],choices,real};
}
export function witness(run,answer) {
  if(run.phase!=='choice'||run.statement!==undefined)return false;
  const q=testimony(run);
  if(!q||!q.choices.includes(answer))return false;
  run.falseMemory=answer!==q.real;
  run.statement=(run.falseMemory?wrong:right)[run.chapter.series-1];
  return true;
}
export const omenFor=run=>HAUNTINGS[run.chapter.id-1].omen;
export const consequence=(run,choice)=>HAUNTINGS[run.chapter.id-1][choice];
