// Fixed educational cases. This module does not accept or classify patient results.
export const INTRO='Calcium binds to troponin C inside a beating heart cell. When heart muscle is injured, cardiac troponin I or T can enter the bloodstream. Blood tests measure these proteins. The EKG records electrical activity.';
export const PROTEINS=[
  ['Troponin C','Binds calcium','During activation, calcium enters the heart cell and triggers more calcium release from internal storage. Calcium binds to troponin C and changes the shape of the troponin complex. The heart shares this form of C with slow skeletal muscle, so routine cardiac injury tests target I or T.'],
  ['Troponin I','Regulates contraction','When calcium is low, troponin I helps prevent actin and myosin from interacting. Calcium binding to C eases this restraint. The cardiac form of I, called cTnI, has features that laboratory antibodies can recognize.'],
  ['Troponin T','Anchors the complex','Troponin T attaches the complex to tropomyosin. When tropomyosin moves, myosin can bind to actin and generate force. The cardiac form of T, called cTnT, is another marker of heart muscle injury.']
];
export const ASSAYS=[
  ['hs-cTnI','High-sensitivity cardiac troponin I','Measures small concentrations of cardiac I, helping clinicians detect injury earlier and compare changes over a short interval.'],
  ['hs-cTnT','High-sensitivity cardiac troponin T','Measures small concentrations of cardiac T for the same purpose. Its reference limits and rules for interpreting a change are specific to the method.'],
  ['cTnI','Conventional cardiac troponin I','Measures cardiac I with less sensitivity at low concentrations. A very early sample can miss a developing rise.'],
  ['cTnT','Conventional cardiac troponin T','Measures cardiac T with an older method. The team uses the timing and reference limit for that method.']
];
export const FORMATS=[
  ['What the label means','The letters cTnI and cTnT also name the proteins. If a report omits “hs,” check the laboratory method before assuming it is conventional. Most teams follow one marker with the same test. High sensitivity describes the test’s ability to measure low concentrations. It says nothing about the severity of the injury.'],
  ['Point-of-care testing','A device near the patient can test I or T, depending on the platform. Some devices report a number and others give a positive or negative result at a set threshold. Check whether that device uses a high-sensitivity method. Test speed and sensitivity are separate features.'],
  ['Serial testing and delta','Serial testing repeats the same measurement. The first sample is time zero. The delta is the change between samples. When the initial result is inconclusive in suspected acute coronary syndrome, U.S. guidance recommends a repeat after 1–2 hours for high-sensitivity methods or 3–6 hours for conventional methods. The clinical team follows its validated local protocol.']
];
export const READING=[
  ['1 · Check the test and units','High-sensitivity results are typically reported in nanograms per liter (ng/L). Some reports use nanograms per milliliter (ng/mL). A result of 0.020 ng/mL equals 20 ng/L. This is a unit conversion only. Never subtract results from different methods, even if the units match.'],
  ['2 · Find the reference limit','The 99th percentile is the level at or below which about 99% of a healthy reference group tested. A value above that limit indicates heart muscle injury. The limit depends on the assay and may differ by sex. It is neither the percentage of heart damaged nor the probability of a heart attack.'],
  ['3 · Examine the trend','A meaningful rise or fall with at least one value above the limit suggests acute injury. Persistently high values with little change can reflect chronic injury. Prior results and symptom timing matter. A single low result early in symptoms can miss an evolving event. A falling result can follow a recent injury.'],
  ['4 · Look for ischemia','Ischemia means the heart muscle gets too little oxygen for its needs. In a suspected heart attack, the team looks for acute injury plus evidence of ischemia, such as typical symptoms, new ischemic EKG changes or compatible imaging. A high value alone cannot identify a blocked artery.'],
  ['5 · Consider other causes','Myocarditis, heart failure, a very fast rhythm, a lung clot, severe infection and kidney disease can accompany elevations. A person with kidney disease can also have a heart attack. Compare the current findings with prior measurements and the clinical picture.'],
  ['6 · Check for misleading results','High doses of biotin in some supplements can make certain assays read falsely low. If results and symptoms disagree, the clinical team can check the test method with the laboratory. Tell the team about supplements.']
];
export const EMERGENCY='In the U.S., call 911 for possible heart attack symptoms such as new chest pressure, shortness of breath or a cold sweat. Do not wait for a blood test. When the EKG and symptoms indicate STEMI, emergency treatment must proceed without waiting for troponin.';
export const EXAMPLE_LIMIT=20;
export const CASES=[
  {id:'A',values:[7,62],story:'New heavy chest pressure. The EKG shows new ischemic ST depression.',
   ask:'Which finding connects the rise to a possible heart attack?',key:'ischemia',
   why:'The rise supports acute heart muscle injury. The symptoms and new ischemic EKG changes provide evidence of ischemia. This combination supports a heart attack and requires emergency evaluation.'},
  {id:'B',values:[7,62],story:'Fever and severe infection. The team has found no evidence of ischemia on assessment, EKG or imaging.',
   ask:'The values match patient A. What does this result establish?',key:'acute',
   why:'The same rise still supports acute injury. Severe infection can injure the heart. Without evidence of ischemia the blood tests alone cannot establish a heart attack. The team must evaluate the cause.'},
  {id:'C',values:[62,62],story:'The patient has chronic kidney disease. Prior results using the same test were similar over several months. There are no new symptoms or EKG changes.',
   ask:'What does the previous record add?',key:'stable',
   why:'The high value has stayed near the patient’s prior level. This favors chronic injury. A stable result over just two hours cannot by itself prove chronicity or rule out an acute problem.'},
  {id:'D',values:[7],story:'New chest pressure started 25 minutes ago. The first EKG is inconclusive. A repeat sample has yet to be taken.',
   ask:'Can this single early result settle the question?',key:'early',
   why:'The first value is below this example’s limit. The sample may be too early to show a rise. The patient needs urgent assessment, with repeat testing and EKGs according to the clinical pathway.'},
  {id:'E',values:[98,62],story:'Symptoms began many hours ago. The cause has yet to be established. The team has no confirming evidence of ischemia so far.',
   ask:'Does the lower second value prove the patient is safe?',key:'acute',
   why:'A meaningful fall from an elevated value can reflect recent acute injury after the peak. Both values remain high. The trend alone neither establishes the cause nor determines whether it is safe to leave.'}
];
const options=[
  ['early','Too early to draw a conclusion'],
  ['ischemia','Acute injury with evidence of ischemia'],
  ['stable','Prior results favor chronic injury'],
  ['acute','Acute injury, cause still uncertain']
];
export const references=[
  ['MedlinePlus · Why troponin is measured','https://medlineplus.gov/lab-tests/troponin-test/'],
  ['CMAJ · Troponin C, I and T','https://pmc.ncbi.nlm.nih.gov/articles/PMC1277047/'],
  ['Heart · Protein functions and other causes','https://pmc.ncbi.nlm.nih.gov/articles/PMC1860726/'],
  ['ACC · Reference limits and changes','https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2022/07/14/18/12/high-sensitivity-ctn-and-2021-chest-pain'],
  ['Joint task force · Definition of myocardial infarction','https://doi.org/10.1093/eurheartj/ehy462'],
  ['ACC/AHA · 2025 acute coronary syndrome guideline','https://doi.org/10.1161/CIR.0000000000001309'],
  ['IFCC · Tables of laboratory assays','https://ifcc.org/ifcc-education-division/emd-committees/committee-on-clinical-applications-of-cardiac-bio-markers-c-cb/biomarkers-reference-tables/'],
  ['FDA · Biotin interference','https://www.fda.gov/medical-devices/in-vitro-diagnostics/biotin-interference-troponin-lab-tests-assays-subject-biotin-interference']
];
export function trendText(example){
  const [a,b]=example.values;
  if(b==null)return 'First draw '+a+' ng/L. Second draw pending. No delta yet.';
  return 'First draw '+a+' ng/L. Two hours later '+b+' ng/L. Delta '+(b>a?'+':'')+(b-a)+' ng/L.';
}
const $=id=>document.getElementById(id);
function el(parent,tag,body='',style=''){
  const node=document.createElement(tag);node.textContent=body;if(style)node.className=style;parent.append(node);return node;
}
function plot(parent,example){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 320 170');svg.setAttribute('aria-hidden','true');
  parent.append(svg);
  function add(name,attrs,t=''){
    const node=document.createElementNS(svg.namespaceURI,name);
    for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);
    node.textContent=t;svg.append(node);
  }
  const y=v=>133-v, xs=[58,260];
  const label=(x,y,t,c='#d9ebf4')=>add('text',{x,y,fill:c,'font-size':12,'text-anchor':'middle'},t);
  add('path',{d:'M20 133H300',stroke:'#546c7b'});
  add('path',{d:'M20 '+y(EXAMPLE_LIMIT)+'H300',stroke:'#ffc767','stroke-dasharray':'4 3'});
  label(160,y(EXAMPLE_LIMIT)-5,'Example limit '+EXAMPLE_LIMIT,'#ffc767');
  const [a,b]=example.values;
  if(b!==undefined)add('line',{x1:xs[0],x2:xs[1],y1:y(a),y2:y(b),stroke:'#65edbc','stroke-width':3});
  else label(xs[1],87,'Pending');
  example.values.forEach((v,i)=>{
    add('circle',{cx:xs[i],cy:y(v),r:4,fill:'#65edbc'});
    label(xs[i],y(v)-12,v+' ng/L');
  });
  label(xs[0],156,'First draw');label(xs[1],156,'2 hours');
}
export function mountTroponin(voice){
  const content=$('troponinContent'),controls=$('troponinPages');
  let page=0,index=0,report='';
  const tell=s=>voice.say(s);
  const menu=(parent,names,selected,choose)=>names.map((label,i)=>{
    const b=el(parent,'button',label);b.type='button';b.setAttribute('aria-pressed',String(i===selected));
    b.onclick=()=>{[...parent.children].forEach(t=>t.setAttribute('aria-pressed',String(t===b)));choose(i);};return b;
  });
  function pairList(pairs){
    const list=el(content,'div','','tnList');
    for(const [title,body]of pairs){const row=el(list,'div');el(row,'h4',title);el(row,'p',body);}
  }
  function cases(){
    const selection=el(content,'div','','row');selection.setAttribute('role','group');selection.setAttribute('aria-label','Practice patients');
    const field=el(content,'div');
    function patient(n,speak=true){
      index=n;field.replaceChildren();
      const sample=CASES[index],grid=el(field,'div','','tnGrid'),chart=el(grid,'div');
      el(chart,'div','Fictional hs-cTnI · example limit '+EXAMPLE_LIMIT+' ng/L','kicker');
      plot(chart,sample);el(chart,'p',trendText(sample));el(chart,'p','Use this reference limit only for these fictional cases. Real limits vary by test.','sub');
      const task=el(grid,'div');el(task,'h3','Patient '+sample.id);el(task,'p',sample.story);el(task,'h4',sample.ask);
      const answerBox=el(task,'div','','tnChoices'),feedback=el(field,'div','','cue');feedback.hidden=true;
      const prompt='Patient '+sample.id+'. '+sample.story+' Fictional high sensitivity troponin I. The example limit is '+EXAMPLE_LIMIT+' ng/L. '+trendText(sample)+' '+sample.ask;
      report=prompt+' Choose an interpretation. '+options.map(t=>t[1]).join('. ')+'.';
      menu(answerBox,options.map(t=>t[1]),-1,i=>{
        const message=(options[i][0]===sample.key?'Correct. ':'Look again. ')+sample.why;
        feedback.hidden=false;feedback.textContent=message;report=prompt+' '+message;tell(message);
      });
      answerBox.setAttribute('role','group');answerBox.setAttribute('aria-label',sample.ask);
      if(speak)tell(report);
    }
    menu(selection,CASES.map(c=>'Patient '+c.id),index,i=>patient(i));patient(index,false);
  }
  function show(n,talk=true){
    page=n;content.replaceChildren();
    if(n===0){
      const table=el(content,'table');const header=el(table,'thead');const row=el(header,'tr');
      for(const title of ['Report label','Test','What it tells you'])el(row,'th',title).scope='col';
      const body=el(table,'tbody');
      for(const [code,name,why]of ASSAYS){const tr=el(body,'tr');el(tr,'th',code).scope='row';el(tr,'td',name);el(tr,'td',why);}
      pairList(FORMATS);
      report=ASSAYS.map(([,name,text])=>name+'. '+text).join(' ')+' '+FORMATS.map(([title,t])=>title+'. '+t).join(' ');
    }else if(n===1){
      const grid=el(content,'div','','tnProteins');
      for(const [part,job,description]of PROTEINS){
        const item=el(grid,'div','','cue');el(item,'div',part,'kicker');el(item,'h3',job);el(item,'p',description);
      }
      const extra='Calcium binding is part of every normal contraction. A blood troponin test cannot tell you how much calcium is in the blood or how strongly the heart pumps. A serum calcium test measures a different substance.';
      el(content,'p',extra);report=PROTEINS.map(([p,j,t])=>p+'. '+j+'. '+t).join(' ')+' '+extra;
    }else if(n===2){pairList(READING);report=READING.map(([k,t])=>k.slice(4)+'. '+t).join(' ');}
    else cases();
    if(talk)tell(report);
  }
  const nav=menu(controls,['Test names','C, I and T','Read a report','Compare patients'],page,show);
  $('tnIntro').textContent=INTRO;
  $('tnSafety').textContent=EMERGENCY;
  for(const [title,href]of references){const a=el(el($('tnReferences'),'li'),'a',title);a.href=href;}
  show(0,false);
  return {describe:()=>INTRO+' '+nav[page].textContent+'. '+report+' '+EMERGENCY};
}
