// The registrar remains authoritative for existing IDs, titles and mastery.
import { readFileSync } from 'node:fs';
import { COURSES, TRACKS, INSTITUTE } from '../src/catalog.mjs';

export const threshold = INSTITUTE.mastery;
export const tracks = [...TRACKS.map(({id,name}) => ({id,name})), {id:'extra',name:'Extra credit'}];
export const rubric = ['Correct reasoning', 'Evidence and sources', 'Method and reproducibility', 'Alternatives and limitations', 'Reflection and communication'];
export const seminars = [
  'Formulate a research question. Define the audience, units and a result that would change your initial prediction.',
  'Compare two references. Cite the author or agency, section and date. Explain which source is more relevant and why.',
  'Submit a worked example with all intermediate steps and a diagram, annotated table or argument map.',
  'Check your result independently using a second method. Resolve differences and retain both attempts.',
  'Audit a plausible wrong answer. Identify the first error and design a check that would catch it next time.',
  'Change one assumption. Quantify its effect or supply a counterexample. Explain what remains invariant.',
  'Apply the method to Kansas City’s Third District or your community. Compare two options using one measurable equity or access criterion.',
  'Give a peer or instructor enough evidence to reproduce your result. Document one objection and revise your work.',
  'Defend a portfolio with a methods section, evidence, limitations and a recommendation. Attach a short version for an employer and explain how your confidence changed.'
];
export function readTrack(id) {
  const source = readFileSync(new URL('./subjects/'+id+'.md', import.meta.url),'utf8');
  return source.split(/^## /m).slice(1).map((body, index) => {
    const [heading,,intro] = body.split('\n');
    const [code,title] = heading.split(' · ');
    const existing = COURSES.find(c=>c.id===code);
    if (existing && (existing.title!==title || existing.track!==id)) throw Error('Review existing ID '+code);
    const rows = body.split('\n').filter(s=>/^\| \d+ \|/.test(s)).map(r=>r.split('|').slice(1,-1).map(p=>p.trim()));
    if (rows.length!==19 || rows.some((r,i)=>r.length!==(i>=9 && i<14?6:3) || r.some(p=>!p) ||
         Number(r[0])!==1+(i<9?i:(i-9)%5))) throw Error('Review tables '+code);
    const weeks = rows.slice(0,9).map(([w,focus,task],i)=>({week:Number(w),focus,task,seminar:seminars[i]}));
    const questions = rows.slice(9,14).map(([,q,...choices],i)=>{
      const [,letter,why] = rows[14+i];
      if (!/^[ABCD]$/.test(letter)||new Set(choices).size!==4) throw Error('Review assessment '+code);
      return {q,choices,a:'ABCD'.indexOf(letter),why,src:code+' · '+title+' · case study'};
    });
    return {id:code,title,track:id,order:index+1,existing:!!existing,credit:id==='extra',brief:intro.split(' · ').slice(1).join(' · '),weeks,questions};
  });
}
export const courses = tracks.flatMap(t=>readTrack(t.id));
export const byID = new Map(courses.map(c=>[c.id,c]));
if (byID.size!==courses.length || threshold!==80) throw Error('Review catalog contract');
export const directory = courses.map(({questions,weeks,brief,...rest})=>({
  ...rest,preview:brief.replace(/^proposed semester\*\* · /,''),sample:rest.order===1||rest.credit?weeks[0].task:null,topics:weeks.map(w=>w.focus),project:weeks.at(-1).task,
  prerequisite:rest.order===1||rest.credit?null:courses.find(c=>c.track===rest.track && c.order===rest.order-1).id
}));
export function grade(items,answers) {
  if (!Array.isArray(answers)||answers.length!==items.length ||
    answers.some(n=>!Number.isInteger(n)||n<0||n>3)) return null;
  const correct=items.reduce((sum,x,i)=>sum+Number(answers[i]===x.a),0);
  return {correct,total:items.length,score:Math.floor(100*correct/items.length),pass:100*correct>=threshold*items.length};
}
