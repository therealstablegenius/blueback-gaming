// YTH-310 bridge evidence transfer practice; separate from the action room.
// Original formative items are in lesson.json. Pure local scoring, no records.
export const PRACTICE_KEY=Object.freeze([1,3,2,0,1,1,2]);
const exactArray=(a,n,max)=>Array.isArray(a)&&a.length===n&&
  Array.from({length:n},(_,i)=>Object.hasOwn(a,i)&&Number.isInteger(a[i])&&a[i]>=0&&a[i]<=max).every(Boolean);
export function scoreTransfer(answers){
  if(!exactArray(answers,7,3))return {complete:false,mastered:false,score:null,feedback:'Finish all seven valid choices in one attempt.'};
  const correct=PRACTICE_KEY.map((k,i)=>answers[i]===k);
  const total=correct.filter(Boolean).length;
  const critical=correct[5]&&correct[6];
  return {complete:true,total,possible:7,scorePercent:Math.floor(100*total/7),critical,mastered:total>=6&&critical,correct};
}
export function scoreCapstone(scores){
  if(!exactArray(scores,5,2))return {complete:false,mastered:false,total:null,feedback:'Review all five rubric dimensions.'};
  const total=scores.reduce((n,s)=>n+s,0),critical=scores[3]===2;
  return {complete:true,total,possible:10,critical,mastered:total>=8&&critical};
}
