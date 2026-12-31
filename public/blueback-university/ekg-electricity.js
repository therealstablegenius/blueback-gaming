import {mountTroponin} from './ekg-troponin.js';
import {LEAD_TARGETS} from './ekg-kit.js';

// Positions, grading and teaching share the same landmark table.
export const ELECTRODES = {
  RA:['Right arm','This is the negative pole of leads I and II. It is also the positive viewpoint of aVR. Swapping the arm cables reverses lead I and exchanges leads II and III.'],
  LA:['Left arm','Lead I compares this arm with the right arm. Lead III uses this arm as its negative pole. The augmented lead aVL looks toward this shoulder. Keep both arm electrodes at comparable levels.'],
  RL:['Right leg','This connection helps the recorder reject interference shared by the electrodes. Many machines feed a small correcting signal through it. It provides no separate diagnostic view and does not set the rhythm.'],
  LL:['Left leg','This is the positive pole in leads II and III and the viewpoint of aVF. These views look toward the feet. The left leg also contributes to the reference for all six chest leads.'],
  V1:['Right of the sternum','This right anterior view is often sensitive to early septal activation and right ventricular forces. A small upward R followed by a deep S is common as the larger left ventricle activates away from V1. Placing V1 or V2 too high can mimic disease.'],
  V2:['Left of the sternum','Count the spaces again on the patient’s left. Together with V1 this gives a second view of the septal and anterior forces. Positioning it too high can change the P wave and the early QRS.'],
  V4:['Left midclavicular line','Find the midpoint of the collarbone and follow a vertical line down to the fifth space. This anterior viewpoint anchors V3, V5 and V6. A nipple is an unreliable landmark because its position varies.'],
  V3:['Between two anchors','Place V2 and V4 first. The midpoint samples the change from right chest to left chest views. The R and S waves often become similar in size around V3 or V4. The exact transition varies.'],
  V5:['Front edge of the armpit','Move horizontally from V4 toward the front fold of the left armpit. This lateral view often shows a taller R as more of the ventricular activation points toward it. Following the downward curve of a rib changes the view.'],
  V6:['Middle of the armpit','Continue around the left side of the chest at the height of V4. This lateral view pairs with V5. Keeping all three at one height helps you compare how the signal changes around the chest.']
};
export const BEAT=[
  ['Start','A pacemaker cell reaches threshold',0,60,
   'In the right atrium, sinoatrial node cells slowly become less negative between beats. A mixed sodium and potassium current called the funny current has a net inward effect here. Calcium currents and other currents help bring the cell to threshold.',
   'In the central sinus node, calcium entering through L-type channels produces most of the upstroke. Potassium flowing out helps reset the voltage. These few cells produce too little voltage to make a distinct mark on a standard EKG.',
   'The sinus node starts the next beat. A surface tracing first shows the surrounding atrial muscle responding.'],
  ['P','The atria activate',60,160,
   'Current passes between neighboring cells through gap junctions. The wave spreads through the right and left atria. In working atrial muscle, fast sodium entry drives the rapid rise in membrane voltage.',
   'The P wave shows the combined atrial depolarization. Atrial contraction follows, adding to ventricular filling. A wave moving down and left often makes an upright P in lead II because the positive pole is on the left leg.',
   'Look for consistent P shapes and ask whether each P is followed by a QRS. An unclear P may be hidden in another wave.'],
  ['PR','Conduction slows, then speeds up',160,220,
   'The atrioventricular node conducts slowly. The delay gives the ventricles time to fill. The impulse then enters the bundle of His, the right and left bundle branches and the rapidly conducting Purkinje network.',
   'The PR segment runs from the end of P to the start of QRS. The PR interval starts earlier, at the beginning of P. It includes atrial conduction and the journey to the first ventricular activation. In this example it lasts 160 milliseconds.',
   'A typical adult PR interval is 120 to 200 milliseconds. Measure several beats. A fixed long interval and progressive lengthening before a missing QRS tell different stories.'],
  ['QRS','The ventricles activate',220,300,
   'The specialized conduction network spreads activation quickly through ventricular muscle. Each working cell opens fast sodium channels as it reaches threshold. The much larger muscle mass of the ventricles creates a prominent signal. Atrial recovery is usually hidden here.',
   'Q is an initial downward deflection before any R. R is the first upward deflection. S is a downward deflection after R. A lead can lack a Q or an S. The letters describe directions on that trace, not three separate contractions.',
   'Measure the full width from the first deflection to the end of the complex. This example is 80 milliseconds. A width of 120 milliseconds or more is wide in this adult exercise. Check several leads and the clinical context.'],
  ['ST','Calcium links voltage to force',300,420,
   'The J point marks the end of QRS and the start of ST. Much of the ventricular muscle is now depolarized together. A surface lead sees little voltage difference even while individual cells remain electrically active.',
   'During the cellular plateau, calcium enters while potassium leaves. Incoming calcium triggers a larger release from storage. Calcium binds troponin C and lets the muscle generate tension. Pressure rises and blood is ejected if the valves, filling and muscle function permit.',
   'Compare the ST segment with the baseline in neighboring leads. A shifted ST segment has several possible causes. One simulator strip cannot establish a heart attack.'],
  ['T','The ventricles recover',420,600,
   'As calcium entry decreases, outward potassium current brings ventricular membrane voltage back toward its resting value. Different regions recover at different times. Their changing voltage differences create the T wave.',
   'A recovery wave has the opposite electrical sign to an activation wave moving the same way. Because the order of recovery often differs from activation, T can point up in a lead with an upright QRS. Calcium removal lets the muscle relax.',
   'The QT interval runs from the first QRS deflection to the end of T. It covers ventricular activation and recovery. It changes with rate, so clinical readers often use a rate-corrected QT, called QTc.'],
  ['TP','The heart fills again',600,800,
   'The segment from the end of T to the next P often serves as a reference level. Most working muscle cells have recovered. The ventricles relax and fill while the sinus node approaches its next threshold.',
   'A small U wave can sometimes follow T. Its source is still debated. It is omitted from this example. The time between adjacent R peaks is the R to R interval. It describes ventricular timing. Compare P to P intervals for atrial timing.',
   'At 25 millimeters per second, four large boxes between R peaks equal 0.8 seconds. For a regular rhythm, 60 divided by 0.8 gives 75 beats per minute. Check for a pulse separately.']
];
export const CELLS=[
  ['Resting voltage','A cell membrane separates charged particles. At rest a working ventricular cell is roughly 90 millivolts more negative inside than outside. Potassium is more concentrated inside. Sodium and free calcium are more concentrated outside. Selective channels allow particular ions to move. The sodium-potassium pump spends ATP to move three sodium ions out and two potassium ions in, maintaining the gradients over many beats.'],
  ['Depolarization','Depolarization means the inside becomes less negative relative to the outside. In a working ventricular cell, phase 0 starts with rapid sodium entry. Fast sodium channels then inactivate and a brief outward potassium current makes a small notch in phase 1. In sinus and AV nodal cells, the upstroke depends much more on calcium. The two cell types have different jobs and different voltage curves.'],
  ['Calcium release','Calcium is a charged ion, written Ca²⁺. In phase 2, voltage opens L-type calcium channels in the surface membrane and its inward folds, the T tubules. The small calcium influx opens nearby ryanodine receptors on the sarcoplasmic reticulum, an internal calcium store. That larger release is called calcium-induced calcium release. The plateau prolongs the period when the cell is difficult to excite again, helping separate successive contractions.'],
  ['Muscle force','Released calcium binds to troponin C. The protein tropomyosin shifts and exposes binding sites on actin. Myosin can now pull on actin using energy from ATP. Millions of these interactions shorten muscle fibers. If ventricular pressure exceeds arterial pressure, the outlet valves open. The pressure wave traveling through an artery is what you feel as a pulse.'],
  ['Repolarization','During phase 3, outward potassium current predominates and the membrane returns toward its negative resting voltage. Relaxation also requires the free calcium level to fall. The SERCA pump uses ATP to return calcium to storage. The sodium-calcium exchanger removes much of the rest from the cell. Calcium leaves troponin and the muscle relaxes. In phase 4 a working cell holds near its resting voltage until activated again.'],
  ['Whole body','Nerves, skeletal muscle and heart muscle all use voltage changes across membranes. The heart has its own pacemaker. Sympathetic input usually speeds the sinus node, improves AV conduction and increases force. Vagal input usually slows the sinus node and AV conduction. Exercise, breathing, medicines and electrolyte levels can influence the tracing. Muscle movement can also add electrical noise.'],
  ['Voltage and circulation','The watery, ion-containing tissues of the torso conduct currents generated by the heart. Surface electrodes sample the resulting voltages. Each lead records a difference between two potentials. Neither one cell’s calcium concentration nor the volume of blood pumped is measured by that voltage. Compare the two patients in Twin patients. Identical electrical timing can accompany very different circulation.']
];
export const AXES=[
  ['I',0,'Left arm minus right arm. This lateral view points to the patient’s left.'],
  ['II',60,'Left leg minus right arm. This inferior view often aligns with the usual direction of atrial activation.'],
  ['III',120,'Left leg minus left arm. This inferior view points toward the feet and the patient’s right.'],
  ['aVR',-150,'Right arm compared with the average of left arm and left leg. It looks toward the right shoulder.'],
  ['aVL',-30,'Left arm compared with the average of right arm and left leg. It looks up and left.'],
  ['aVF',90,'Left leg compared with the average of the two arms. It looks down toward the feet.']
];
export function projection(angle,axis){return Math.cos((angle-axis)*Math.PI/180);}
const $=id=>document.getElementById(id);
const put=(id,s)=>{$(id).textContent=s;};
function svg(parent,tag,attrs){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  parent.append(e);return e;
}
function buttons(container,labels,onChange){
  const controls=labels.map((label,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;
    $(container).append(b);b.onclick=()=>choose(i);return b;
  });
  function choose(i,announce=true){
    controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    onChange(i,announce);
  }
  return choose;
}
export function mountElectricity(voice,leads){
  const chapters=[...document.querySelectorAll('[data-lesson]')];
  let current='pads',beat=0,axis=1,selected='RA';
  const troponin=mountTroponin(voice);
  const speech=()=>current==='troponin'?troponin.describe():[...$(current).querySelectorAll('h3,p,strong:not(label strong)')].map(e=>e.textContent).join(' ');
  const announce=()=>voice.say(speech());
  const map=$('torso').cloneNode(true);
  map.id='exampleTorso';map.removeAttribute('tabindex');map.removeAttribute('aria-describedby');map.setAttribute('role','img');
  for(const id of ['cursor','placed','targets'])map.querySelector('#'+id).remove();
  for(const node of map.querySelectorAll('[id]'))node.id='lesson-'+node.id;
  map.querySelector('[fill="url(#skin)"]').setAttribute('fill','url(#lesson-skin)');
  $('padMap').append(map);
  const pads=Object.keys(ELECTRODES),markers=[];
  const selectPad=buttons('padSwitch',pads,(i,talk)=>{
    selected=pads[i];const [name,why]=ELECTRODES[selected];
    put('padTitle',selected+' · '+name);put('padWhere','Place the electrode at the '+LEAD_TARGETS[selected].label+'.');
    put('padWhy',why);
    put('padTip',selected.startsWith('V')?'Find the sternal angle, where the second rib attaches. The gap just below that rib is the second intercostal space. Count down the spaces on each side. Place V4 before V3.':'For a standard resting recording, place paired tabs at comparable positions on relaxed limbs. Follow the cable labels because color schemes differ. Moving limb tabs to the torso can change the tracing.');
    map.setAttribute('aria-label',selected+' highlighted on a patient facing you. '+$('padWhere').textContent);
    markers.forEach((g,j)=>g.firstChild.setAttribute('fill',i===j?'#ffc767':'#99e6ff'));
    if(talk)voice.say(['padTitle','padWhere','padWhy','padTip'].map(k=>$(k).textContent).join('. '));
  });
  pads.forEach((key,i)=>{
    const {x,y}=LEAD_TARGETS[key],g=svg(map,'g',{transform:'translate('+x+' '+y+')'});
    svg(g,'circle',{r:3.1,stroke:'#071620','stroke-width':.5});
    svg(g,'text',{'text-anchor':'middle','font-size':2.75,'font-weight':'800',y:1,fill:'#071620'}).textContent=key;
    markers.push(g);g.onclick=()=>selectPad(i);
  });
  const lines=AXES.map(([name,degrees])=>{
    const r=degrees*Math.PI/180;
    const g=svg($('leadLines'),'g',{});
    svg(g,'path',{d:'M160 140l'+106*Math.cos(r)+' '+106*Math.sin(r),'stroke-width':2,stroke:'currentColor'});
    svg(g,'text',{x:160+124*Math.cos(r),y:146+124*Math.sin(r),'text-anchor':'middle','font-size':16,fill:'currentColor'}).textContent=name;
    return g;
  });
  function angleChange(talk){
    const [name,angle,body]=AXES[axis],a=Number($('electricAngle').value),amount=projection(a,angle);
    const sign=Math.abs(amount)<.03?'Almost flat':amount>0?'Upward':'Downward';
    put('axisTitle','Lead '+name+' · '+angle+'°');put('axisWhy',body);put('angleText',a+'°');
    put('axisEffect',sign+' deflection · '+Math.round(100*Math.abs(amount))+'% of the vector length');
    $('electricAngle').setAttribute('aria-valuetext',a+' degrees. '+$('axisEffect').textContent);
    $('electricVector').setAttribute('transform','rotate('+a+' 160 140)');
    $('projection').setAttribute('d','M3 47H120L150 '+(47-amount*42)+' 180 47H297');
    lines.forEach((g,i)=>g.setAttribute('color',axis===i?'#65edbc':'#90a9bb'));
    if(talk)voice.say('Lead '+name+'. '+body+' At '+a+' degrees. '+$('axisEffect').textContent);
  }
  const selectAxis=buttons('axisSwitch',AXES.map(t=>t[0]),(i,talk)=>{axis=i;angleChange(talk);});
  $('electricAngle').oninput=()=>angleChange(false);
  $('electricAngle').onchange=()=>angleChange(true);
  const selectBeat=buttons('beatSwitch',BEAT.map(t=>t[0]),(i,talk)=>{
    beat=i;const [name,title,from,to,body,ion,read]=BEAT[i];
    $('phaseLight').setAttribute('x',from);$('phaseLight').setAttribute('width',to-from);
    put('beatTime','Part '+(i+1)+' of 7 · '+from+'–'+to+' ms on this example');
    put('beatTitle',name+' · '+title);put('beatBody',body);put('beatIon',ion);put('beatRead',read);
    put('advanceBeat',i===6?'Start again':'Next part');
    if(talk)voice.say([title,body,ion,read].join(' '));
  });
  const selectCell=buttons('cellSwitch',CELLS.map(t=>t[0]),(i,talk)=>{
    const [x,w]=[[54,43],[97,29],[126,139],[140,153],[265,79],[54,348],[54,348]][i];
    $('cellLight').setAttribute('x',x);$('cellLight').setAttribute('width',w);
    put('cellTitle',CELLS[i][0]);put('cellBody',CELLS[i][1]);
    if(talk)voice.say(CELLS[i].join('. '));
  });
  function open(id=current,update=true){
    current=id;
    if(update)try{history.replaceState(null,'',id==='troponin'?'#troponin':'#electricity');}catch{}
    chapters.forEach(b=>{
      const on=b.dataset.lesson===id;
      b.setAttribute('aria-pressed',String(on));$(b.dataset.lesson).hidden=!on;
    });
    if(id==='pads')leads.guide();
    put('lessonNext',id==='troponin'?'Back to electrodes':'Next chapter');
    put('testTwins',$('ekg-start-btn').disabled?'Return to active patient':'Try twin patients');
    announce();
  }
  function navigate(id){open(id);const b=chapters.find(el=>el.dataset.lesson===id);b.focus();b.scrollIntoView({block:'nearest'});}
  chapters.forEach(b=>b.onclick=()=>open(b.dataset.lesson));
  $('speakLesson').onclick=()=>{announce();if($('narrator').getAttribute('aria-pressed')!=='true')$('narrator').click();};
  $('advanceBeat').onclick=()=>selectBeat((beat+1)%BEAT.length);
  $('seeCell').onclick=()=>navigate('cell');
  $('lessonNext').onclick=()=>navigate(chapters[(chapters.findIndex(b=>b.dataset.lesson===current)+1)%chapters.length].dataset.lesson);
  $('practicePads').onclick=()=>{$('tab-leads').click();$('tab-leads').focus();};
  $('testTwins').onclick=()=>{
    const m=$('ekg-mode-select');
    if(!m.disabled&&!$('ekg-start-btn').disabled&&m.value!=='twins'){m.value='twins';m.dispatchEvent(new Event('change'));}
    $('tab-monitor').click();$('tab-monitor').focus();
  };
  selectPad(0,false);selectAxis(1,false);selectBeat(0,false);selectCell(0,false);
  return {open,to(id){current=id;$('tab-electricity').click();$('tab-electricity').focus();}};
}
