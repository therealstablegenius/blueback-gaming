import {extraConcepts} from './extra.js';
import {CONCEPTS} from './concepts.js';
const words=t=>String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const filler=new Set('howard tell me a an and are is i do did it what who about how why can please the of where when to which for my in this or you explain with does mean means'.split(' '));
export function guide(course,request,prior=[],catalog=[]){
  const q=words(request).filter(w=>!filler.has(w)),query=q.join(' ');
  const latest=prior.at(-1);
  if(!q.length)return 'Ask me about a course term, your last result, or what to practice next.';
  if(q.some(w=>['next','review','practice','missed','mistakes','score','result','progress','study'].includes(w))){
    if(!latest)return 'Begin with the first form in this course. After you answer, I can point out which ideas to revisit.';
    const miss=latest.answers?.find(a=>!a.correct&&a.confidence==='sure')||latest.answers?.find(a=>!a.correct);
    return 'Your latest result was '+latest.score+'%. '+latest.next+(miss?' Revisit this question. '+miss.prompt+' '+miss.why:'');
  }
  if(q.some(w=>['test','passing','pass','credit','grading'].includes(w)))return 'Answer at least eight out of ten correctly on an independent test. A revealed answer or flagged question keeps the test out of independent passes. Official credit requires an instructor.';
  if(q.some(w=>['treatment','prescribe','diagnose','dosage','emergency','diagnosis'].includes(w)))return 'I can explain course vocabulary and recorded practice results. I cannot evaluate an actual person or advise on a real emergency.';
  const ranked=[];
  for(const [id,rows] of Object.entries({...CONCEPTS,...extraConcepts}))for(const item of rows){
    const [term,cue]=item.split('|'),label=words(term).join(' '),body=words(cue);
    const match=q.filter(w=>label.split(' ').includes(w)||body.includes(w)).length;
    if(!match || match<Math.ceil(q.length*.5))continue;
    const score=match/q.length+(id===course?0.20:0)+(label===query?3:query.includes(label)?1:0);
    ranked.push({id,term,cue,score});
  }
  ranked.sort((a,b)=>b.score-a.score);
  if(!ranked.length)return 'I could not match that to a course card. Try a specific term such as “calipers” or ask what to study next.';
  const top=ranked[0];
  const name=catalog.find(c=>c.id===top.id)?.title||top.id;
  return name+'. '+top.term+' — '+top.cue+'. Try describing it in your own words before you look back.';
}
