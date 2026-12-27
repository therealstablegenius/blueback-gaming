// Fictional narrative and synthetic training phantom. No clinical treatment or
// procedural injury model is implemented. All meters are arbitrary game values.
export const QUESTIONS=Object.freeze([
 {organ:'Heart',q:'Which organ pumps blood around the body?',options:['Lungs','Heart','Stomach','Kidneys'],answer:1,info:'The heart is a muscular pump. It moves blood through the lungs and throughout the body.'},
 {organ:'Lungs',q:'Which organs exchange oxygen and carbon dioxide?',options:['Lungs','Liver','Brain','Spleen'],answer:0,info:'The lungs exchange oxygen and carbon dioxide between the air and blood.'},
 {organ:'Kidneys',q:'Which organs filter blood and help regulate water balance?',options:['Intestines','Pancreas','Kidneys','Heart'],answer:2,info:'The kidneys filter blood, remove waste in urine, and help regulate fluid balance.'},
 {organ:'Liver',q:'Which organ processes nutrients and produces bile?',options:['Brain','Lungs','Heart','Liver'],answer:3,info:'The liver processes nutrients, produces bile, and helps the body handle waste substances.'},
 {organ:'Brain',q:'Which organ coordinates movement, memory, and thought?',options:['Brain','Stomach','Liver','Kidneys'],answer:0,info:'The brain coordinates movement, sensation, thought, memory, and many automatic body functions.'},
 {organ:'Intestines',q:'Where is most nutrient absorption from food performed?',options:['Heart','Small intestine','Lungs','Bladder'],answer:1,info:'The small intestine absorbs most nutrients from digested food.'},
 {organ:'Pancreas',q:'Which organ makes insulin and digestive enzymes?',options:['Liver','Kidneys','Pancreas','Brain'],answer:2,info:'The pancreas produces digestive enzymes and hormones including insulin, which helps regulate blood glucose.'},
 {organ:'Skin',q:'Which organ provides a protective outer barrier?',options:['Skin','Heart','Liver','Stomach'],answer:0,info:'Skin forms a protective barrier, helps regulate temperature, and senses the environment.'}
]);
export const PROCEDURE=Object.freeze([
 {label:'Instrument check',tool:'Scan',x:-1,z:-1,info:'Scan the synthetic training pad.'},
 {label:'Alignment',tool:'Align',x:1,z:-1,info:'Align the virtual precision tool to the guide.'},
 {label:'Synthetic patch',tool:'Patch',x:0,z:1,info:'Apply a virtual patch to the nonliving training pad.'},
 {label:'Verification',tool:'Scan',x:0,z:0,info:'Verify the completed training device.'}
]);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function createSimulation(mode='story'){
 if(!['story','lab'].includes(mode))throw new Error('Unknown simulation mode');
 return {mode,status:'active',phase:0,correct:0,wrong:0,attempts:0,pressure:0,remaining:mode==='story'?120:Infinity,
  elapsed:0,paused:false,feedback:'',explanation:'',tool:'Scan',x:0,z:0};
}
export const question=s=>QUESTIONS[s.phase];
export const task=s=>PROCEDURE[s.phase];
export function answer(s,i){
 if(s.mode!=='story'||s.status!=='active'||s.paused||s.feedback||!Number.isInteger(i)||i<0||i>3)return false;
 const q=question(s);if(!q)return false;s.attempts++;
 s.explanation=q.info;
 if(i===q.answer){s.correct++;s.pressure=clamp(s.pressure-10,0,100);s.feedback='correct';}
 else{s.wrong++;s.pressure=clamp(s.pressure+34,0,100);s.feedback='incorrect';}
 return true;
}
export function next(s){
 if(s.mode!=='story'||s.status!=='active'||s.paused||!s.feedback)return false;
 if(s.wrong>=3){s.status='failed';return true;}
 s.phase++;s.feedback='';s.explanation='';
 if(s.phase>=6){s.status=s.correct>=4?'complete':'failed';}
 return true;
}
export function moveProbe(s,dx,dz){
 if(s.mode!=='lab'||s.status!=='active'||s.paused)return false;
 s.x=clamp(s.x+Math.sign(dx),-1,1);s.z=clamp(s.z+Math.sign(dz),-1,1);return true;
}
export function selectTool(s,t){if(s.mode!=='lab'||s.status!=='active'||s.paused||!['Scan','Align','Patch'].includes(t))return false;s.tool=t;return true;}
export function applyTool(s){
 if(s.mode!=='lab'||s.status!=='active'||s.paused)return false;
 const p=task(s);s.attempts++;
 if(s.tool!==p.tool||s.x!==p.x||s.z!==p.z){s.wrong++;s.feedback='Tool or location does not match the training guide. Try again.';return false;}
 s.correct++;s.feedback='Training check accepted.';s.phase++;
 if(s.phase===PROCEDURE.length)s.status='complete';return true;
}
export function tickSimulation(s,dt){
 if(s.status!=='active'||s.paused||!Number.isFinite(dt)||dt<=0)return;
 // Reading the explanation does not consume rescue time.
 if(s.mode==='story'&&s.feedback)return;
 s.elapsed+=dt;
 if(s.mode==='story'){s.remaining=clamp(s.remaining-dt,0,120);if(s.remaining===0)s.status='failed';}
}
export function setPaused(s,v){if(s.status==='active')s.paused=!!v;}
export function snapshot(s){return {...s,remaining:Number.isFinite(s.remaining)?Math.ceil(s.remaining):null};}
