// Stable projection of the simulator's existing numbered, fictional exercises.
import {pointByNumber,contexts,types} from './surgery-catalog.js';
import {RUNNER_TOOLS} from './surgery-engine.js';
export const base=140, goal=1_000_000, limit=goal-base;
const units={N:'newtons',W:'watts',mmHg:'millimeters of mercury'};
const prompts=[
  'What will you check before you start?',
  'Which change on the display would make you pause?',
  'How will you know the simulator credited your action?',
  'What would you point out to a partner watching this step?',
  'Can you name one error to look for in the replay?',
  'What will you compare with your previous attempt?',
  'Which instrument is selected, and what does the input slider measure?',
  'What would you record in your debrief?',
  'Which part of this exercise would you practice again?',
  'How would you explain your decision to the instructor?'
];
const practice=[
 'Watch the progress bar. Below the range, progress stops. Above it, the simulator records damage.',
 'Compare your input with the gauge. If progress stops, check the tool and its position before increasing the setting.',
 'Aim for the middle of the range. Which change on the gauge tells you to ease off?',
 'Pause with the tip over the target. Check your setting again before you apply it.',
 'Watch the gauge while you move. What happens to the score when you exceed the upper limit?'
];
function spoken(t){
 return t.replace(/(\d)\s*[–—-]\s*(?=\d)/g,'$1 to ')
  .replace(/(\d+(?:\.\d+)?)\s*(mmHg|N|W)\b/g,(_,n,u)=>n+' '+(n==='1'?units[u].replace(/s\b/,''):units[u]))
  .replace(/SpO[₂2]/gi,'S P O two').replace(/ETCO[₂2]/gi,'end tidal C O two')
  .replace(/\bCPR\b/g,'C P R').replace(/\bCABG\b/g,'coronary bypass')
  .replace(/\bRoux-en-Y\b/g,'Roo en why').replace(/\bRoux\b/g,'Roo')
  .replace(/\bOSATS\b/g,'O sats').replace(/\bmmHg\b/g,'millimeters of mercury')
  .replace(/\bIV\b/g,'I V').replace(/\bBP\b/g,'B P').replace(/\bICP\b/g,'I C P')
  .replace(/[;:]/g,'. ').replace(/[/&]/g,' and ').replace(/\s+,/g,',').replace(/\s+/g,' ').trim();
}
export function makeLine(n){
 if(!Number.isSafeInteger(n)||n<1||n>limit)throw Error('Outside recording queue');
 const p=pointByNumber(n),[c,s]=contexts[(n-1)%contexts.length],k=c.steps.indexOf(s);
 const cycle=Math.floor((n-1)/contexts.length),variant=Math.floor(cycle/(16*types.length));
 const intro='Simulation practice. '+c.name+'. Step '+(k+1)+'. ';
 let text;
 if(cycle===0){
   const instrument=RUNNER_TOOLS[s.tool];
   const [lo,hi]=s.forceBand;
   const tool={scope:'camera',saw:'saw'}[s.tool]||instrument.name.toLowerCase();
   text=intro+s.name+'. The simulated '+tool+' range is '+lo+' to '+hi+' '+instrument.unit+'. '+practice[k%practice.length];
 }else{
   text=intro+p.narration+' '+prompts[variant];
 }
 return {n,id:p.id,procedure:p.procedure,step:p.step,text:spoken(text),voice:'am_eric',speed:1.02,fire:1.45,kbps:48,hz:24000};
}
