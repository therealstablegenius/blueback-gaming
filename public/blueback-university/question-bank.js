import {COURSES} from './expanded-catalog.js';
import {TESTS as STARTER} from './institute-tests.js';
import {extraConcepts,extraProblems} from './extra.js';
import {CONCEPTS} from './concepts.js';
import {PROBLEMS} from './problems.js';

export const BANK_VERSION='BU-10000-v1';
export const formCount=id=>['MED-201','MED-210'].includes(id)?12:extraConcepts[id]?8:extra.has(id)?25:20;
const extra=new Set(['MED-140','MED-110','MED-130','MED-220']);
const round=x=>Math.round(x*1000)/1000;
const sum=(a,b,c)=>[a+b+c,a+' + '+b+' + '+c];
const multiply=(a,b)=>[a*b,a+' × '+b];
const subtract=(a,b)=>[a-b,a+' − '+b];
const ratio=(a,b)=>[a/b*100,a+' ÷ '+b+' × 100'];
const rest=(a,b,c)=>[a-b-c,a+' − '+b+' − '+c];
const timeRate=(a,b)=>[60*a/b,a+' × 60 ÷ '+b];
function operands(kind,r) {
  const a=r(8,25),b=r(3,15),c=r(2,9),h=r(2,6),s=r(4,18);
  const table={
    total:[[a,b,c],sum],weight:[[a*500,b*400,c*450],sum],span:[[r(25,33),r(25,33),r(3,8)],sum],
    cost:[[r(4,28),b,c],(x,y,z)=>[x*z+y,z+' × '+x+' + '+y]],
    balance:[[a+b+c,a,b],rest],remain:[[a+b+c+12,a,b],rest],
    groups:[[a*2+c,b],(x,y)=>[Math.ceil(x/y),'Divide '+x+' by '+y+' and round up to a whole group']],
    rate:[[s*h,20*h],ratio],margin:[[s*a*5,100*a],ratio],
    change:[[a+20,a+20+s],(x,y)=>subtract(y,x)],gap:[[a,b],multiply],
    drop:[[a+32,b+10],subtract],density:[[s/10,10*c],multiply],
    riders:[[a+13,b,c],(x,y,z)=>[x-y+z,x+' − '+y+' + '+z]],
    coil:[[b*h+a,b,h],(x,y,z)=>[x-y*z,x+' − ('+y+' × '+z+')']],
    small:[[r(2,9),c],multiply],voyage:[[s,h],multiply],speed:[[s*h,h],(x,y)=>[x/y,x+' ÷ '+y]],
    moment:[[a*10,c],multiply],depth:[[a/2,b/10],(x,y)=>[x+y,x+' + '+y]],tide:[[(a+b)/10,b/10],subtract],
    ground:[[a*5+75,b],subtract],aviation:[[a*12,c*5],(x,y)=>[x*y/60,x+' × '+y+' ÷ 60']],
    fuel:[[a,h],multiply],alt:[[a*100,(a+b)*100],(x,y)=>subtract(y,x)],
    vertical:[[s*100,h],multiply],
    turn:[[r(200,355),s*10],(x,y)=>[(x+y)%360,'Add '+x+' and '+y+' and wrap the result at 360 degrees']],
    profit:[[a*100+b*10,a*100],subtract],teu:[[a,b],(x,y)=>[x+2*y,x+' + (2 × '+y+')']],
    duty:[[c,100*a],(x,y)=>[y*x/100,y+' × '+x+' ÷ 100']],
    kids:[[b+h,b],subtract],kidsadd:[[r(2,12),c],(x,y)=>[x+y,x+' + '+y]],
    kidneed:[[a+c,c],subtract],pay:[[a+9,b],multiply],
    scale:[[h,h*a],(x,y)=>[y/x,y+' ÷ '+x]],
    cardiac:[[a*4+12,s*4+40],multiply],minute:[[a*20+100,b+7],multiply],
    pulse:[[a,h*5],timeRate],pressure:[[a+100,b+60],subtract],
    cpr:[[r(15,50),5*h],timeRate],boxes:[[r(2,36)],x=>[x*40,x+' × 40 milliseconds at 25 mm/s']],
    rr:[[r(18,72)*20],x=>[Math.round(60000/x),'Divide 60,000 milliseconds by '+x+' and round to the nearest whole beat']],
    gain:[[[5,10,20][r(0,2)],b],(x,y)=>[y/x,y+' ÷ '+x]],
    strip:[[r(5,23),r(0,1)?6:10],timeRate],sample:[[[125,250,500,1000][r(0,3)],r(2,14)],multiply],
    tip:[[a,b+a],(x,y)=>[2*x-y,'Tip coordinate = (2 × '+x+') − '+y]],
    pixel:[[2**r(6,11),2**r(6,11)],multiply],
    mean:[[a*3,b*3,c*3],(x,y,z)=>[(x+y+z)/3,'('+x+' + '+y+' + '+z+') ÷ 3']]
  };
  const [values,fn]=table[kind];
  const [raw,expression]=fn(...values);
  const value=round(raw);
  return {values,value,expression,approx:Math.abs(value-raw)>.00001};
}

function generate(course){
  const id=course.id, FORMS=formCount(id),terms=(CONCEPTS[id]||extraConcepts[id]).map(pair=>pair.split('|'));
  let state=[...id].reduce((s,c)=>s*31+c.charCodeAt(0)>>>0,177);
  const r=(lo,hi)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return lo+Math.floor(state/4294967296*(hi-lo+1));};
  const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=r(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
  const all=(STARTER[id]||[]).map(q=>({...q,origin:'original',skill:'course review'}));
  const seen=new Set(all.map(i=>i.q));
  function add(skill,q,correct,others,why,src,data={}){
    if(seen.has(q))return false;
    const choices=shuffle([correct,...others]);
    if(choices.length!==4 || new Set(choices).size!==4)throw Error(id+' invalid choices '+q);
    seen.add(q);
    all.push({skill,q,choices,a:choices.indexOf(correct),why,src,origin:'generated',...data});
    return true;
  }
  const source=id+' · Howard concept cards';
  const explain=i=>terms[i][0]+' — '+terms[i][1]+'.';
  const distract=(i,j=-1)=>shuffle([...terms.keys()].filter(k=>k!==i&&k!==j));
  // Rotate the list so no unordered pair repeats. Four options require identifying both concepts.
  let circle=shuffle([...terms.keys()]);
  const pairs=[];
  for(let cycle=0;cycle<(terms.length===16?7:6);cycle++){
    for(let slot=0;slot<terms.length/2;slot++)pairs.push([circle[slot],circle[terms.length-1-slot]]);
    circle=[circle[0],circle.at(-1),...circle.slice(1,-1)];
  }
  const code=course.title+' · ';
  for(const [i,[term,cue]] of terms.entries()) {
    add('recognition',code+'Which term fits “'+cue+'”?',term,distract(i).slice(0,3).map(k=>terms[k][0]),explain(i),source,{concepts:[i]});
  }
  for(const [i,j] of pairs){
    const [k,l]=distract(i,j), join=(x,y)=>terms[x][0]+' / '+terms[y][0];
    const wrong=[join(k,j),join(i,l),join(k,l)];
    const models=['Match the two descriptions in order.','Which labels belong on these two cards, in order?','Complete both entries in order.'];
    add('discrimination',code+models[r(0,2)]+' ① '+terms[i][1]+' ② '+terms[j][1],
      join(i,j),wrong,explain(i)+' '+explain(j),source,{concepts:[i,j]});
  }
  for(const [i,[term,cue]] of terms.entries()) {
    add('meaning',code+'Which description fits “'+term+'”?',cue,distract(i).slice(0,3).map(k=>terms[k][1]),explain(i),source,{concepts:[i]});
  }
  const tasks=PROBLEMS[id]||extraProblems[id], n=10*FORMS;
  for(let index=0;all.length<n;index++){
    const [kind,pattern,unit]=tasks[index%tasks.length].split('|');
    for(let attempt=0;attempt<5000;attempt++){
      if(attempt===4999)throw Error(id+' exhausted '+kind);
      const {values,value,expression,approx}=operands(kind,r);
      const q=pattern.replace(/\b[A-C]\b/g,(m,at)=>{
        if(m==='A' && (!at||/^A (marker|clerk|displayed)\b/.test(pattern.slice(at))))return m;
        const val=values['ABC'.indexOf(m)];
        if(val===undefined)throw Error(pattern);
        return String(val);
      })+(approx?' Round to three decimal places.':'');
      if(seen.has(q))continue;
      const fmt=v=>unit==='$'?'$'+v:String(v)+(['%','°'].includes(unit)?'':' ')+unit;
      const step=Number.isInteger(value)?Math.max(1,Math.round(Math.abs(value)*.08)):value<4?.05:.25;
      const wrong=shuffle([-1,1,-2,2,-3,3,4,-4,5]).map(d=>round(value+d*step))
        .filter(v=>(v>=0||kind==='tip')&&(unit!=='%'||v<=100)&&(unit!=='°'||v<360));
      if(wrong.length<3)continue;
      add('application',q,fmt(value),wrong.slice(0,3).map(fmt),expression+' = '+fmt(value)+'.',id+' · Worked exercise using the supplied values',
        {calculation:{kind,values,value,unit}});
      break;
    }
  }
  // Distribute the skills among the forms for this course. A form contains ten items.
  const forms=Array.from({length:FORMS},()=>[]);
  let slot=0;
  for(const item of all.filter(a=>a.skill!=='application')){
    const candidates=forms.map((f,i)=>({f,i})).filter(({f})=>f.length<9&&!f.some(old=>old.concepts?.some(k=>item.concepts?.includes(k))));
    const bySize=(a,b)=>a.f.length-b.f.length||((a.i-slot+FORMS)%FORMS)-((b.i-slot+FORMS)%FORMS);
    const entry=(candidates.length?candidates:forms.map((f,i)=>({f,i})).filter(({f})=>f.length<9)).sort(bySize)[0];
    entry.f.push(item);slot=(entry.i+1)%FORMS;
  }
  for(const item of all.filter(a=>a.skill==='application')){
    const best=[...forms].sort((a,b)=>a.length-b.length||a.filter(x=>x.calculation?.kind===item.calculation.kind).length-b.filter(x=>x.calculation?.kind===item.calculation.kind).length)[0];
    best.push(item);
  }
  return forms.flatMap((f,i)=>f.map((q,j)=>({...q,form:i+1,id:id+'-'+String(i+1).padStart(2,'0')+'-'+String(j+1).padStart(2,'0')})));
}
export const TESTS=Object.fromEntries(COURSES.map(c=>[c.id,generate(c)]));
