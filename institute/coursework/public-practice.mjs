// Separate, public-only formative bank. Never import or serialize the graded keys.
import {readFileSync} from 'node:fs';
import {directory} from './catalog.mjs';
const lines=readFileSync(new URL('./public-practice.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
const bank=Object.fromEntries(directory.map(c=>[c.id,[]]));
function item(q,right,wrong,why,seed){
  const options=[right,...wrong];
  if(!q||!why||options.length!==4||new Set(options).size!==4||options.some(x=>!x))throw Error('Malformed public practice: '+q);
  const offset=seed%4;
  return {q,choices:[...options.slice(offset),...options.slice(0,offset)],a:(4-offset)%4,why};
}
for(const line of lines){
  const [id,q,right,...rest]=line.split('|');
  if(!bank[id]||rest.length!==4)throw Error('Review public practice '+id);
  bank[id].push(item(q,right,rest.slice(0,3),rest[3],bank[id].length+directory.findIndex(c=>c.id===id)));
}
for(const [i,c] of directory.entries()){
  const b=bank[c.id];
  if(b.length!==2)throw Error('Expected two course-specific checks for '+c.id);
  b.push(
    item('Before working on '+c.title+', which preparation best tests your understanding?',
      'Predict an answer and identify the facts or rule you will use',
      ['Copy a result before trying','Choose without reading the case','Treat confidence as proof'],
      'A prediction makes later checking and revision useful.',i+2),
    item('While investigating '+c.topics[4]+', what should you do when your result conflicts with the evidence?',
      'Locate the first mismatch, revise your approach and check again',
      ['Discard the conflicting observation','Change the result without explanation','Keep the first answer regardless'],
      'An error log and a repeatable check help distinguish mistakes from evidence.',i+3),
    item('Which reflection best shows progress in '+c.title+'?',
      'Explain your method, cite the evidence and identify a next step',
      ['Report only a confidence rating','Copy another learner’s explanation','List only your preferred answer'],
      'Explain both the reasoning and a concrete improvement; the score is not the whole story.',i+4));
}
export const publicPractice=bank;
export function scorePractice(id,answers){
  const qs=bank[id];
  if(!qs||!Array.isArray(answers)||answers.length!==qs.length||answers.some(n=>!Number.isInteger(n)||n<0||n>3))return null;
  const correct=qs.reduce((n,q,i)=>n+Number(q.a===answers[i]),0);
  return {correct,total:qs.length,score:Math.round(100*correct/qs.length),review:qs.map((q,i)=>({correct:q.a===answers[i],answer:q.choices[q.a],why:q.why}))};
}
