// Separate public formative page. State is scoped to this in-memory page attempt.
let studySmartGeneration=0,studySmartAttempt=null;
function leaveStudySmart(){
 studySmartGeneration++;studySmartAttempt=null;
 if(box.querySelector('.study-smart'))window.speechSynthesis?.cancel();
}
const studySmartCourse='YTH-201';
const studySmartRoute=id=>'practice/'+studySmartCourse+'/calibration-'+id.toLowerCase();
const smartSelect=(name,options)=>'<select name="'+name+'">'+options.map(([val,label])=>'<option value="'+esc(val)+'">'+esc(label)+'</option>').join('')+'</select>';
const smartAudio=()=>'<div class="row"><button type="button" class="alt" data-smart-speech="read">Read aloud</button><button type="button" class="alt" data-smart-speech="stop">Stop narration</button><span data-smart-audio-status role="status" aria-live="polite"></span></div>';
function stopStudySmartSpeech(){
 studySmartGeneration++;window.speechSynthesis?.cancel();
}
function smartBindAudio(){
 box.querySelectorAll('[data-smart-speech]').forEach(button=>button.onclick=()=>{
  const group=button.closest('fieldset,section'),status=group?.querySelector('[data-smart-audio-status]');
  if(!status)return;
  const speech=window.speechSynthesis;stopStudySmartSpeech();const generation=studySmartGeneration;
  box.querySelectorAll('[data-smart-audio-status]').forEach(el=>el.textContent='');
  if(button.dataset.smartSpeech==='stop'){status.textContent='Narration stopped.';return;}
  if(!speech||!window.SpeechSynthesisUtterance){status.textContent='Speech unavailable. Read the text above.';return;}
  const voice=speech.getVoices().find(v=>v.localService&&/^en(?:$|[-_])/i.test(v.lang));
  if(!voice){status.textContent='No local English voice is available. Read the text above.';return;}
  const text=[...group.querySelectorAll('legend,label,p')].filter(e=>!e.closest('details')).map(e=>e.innerText).join('. ');
  const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;
  status.textContent='Narration requested. Use Stop narration at any time.';
  u.onend=()=>{if(generation===studySmartGeneration)status.textContent='Narration finished.';};
  u.onerror=()=>{if(generation===studySmartGeneration)status.textContent='Narration unavailable. Read the text above.';};
  speech.speak(u);
 });
}
function smartBindForm(id,handler){
 const f=$(id);f.addEventListener('submit',event=>{event.preventDefault();event.stopPropagation();handler(Object.fromEntries(new FormData(f)));});
}
function smartFocus(){
 window.scrollTo(0,0);$('content').focus({preventScroll:true});
}
function studySmartPage(formId){
 stopStudySmartSpeech();studySmartAttempt=null;
 if(!Object.hasOwn(studySmartPractice.forms,formId))return practiceCenter(studySmartCourse);
 const d=studySmartPractice,other=formId==='A'?'B':'A';
 view('<div class="study-smart">'+link('practice/'+d.course,'Return to starter checks')+' '+header(d.course+' · optional formative practice','Study Smart · Form '+formId)+
 '<section class="focus"><p>'+esc(d.level)+'</p><p><b>Prerequisites:</b> '+esc(d.prerequisites)+'</p><h2>Learning outcomes</h2><ol>'+d.outcomes.map(o=>'<li>'+esc(o)+'</li>').join('')+'</ol><p>Six recognition checks; try recalling the answer before reading the choices. Practice target: at least 5 of 6, including critical checks 1 and 5 in the same attempt. No grades, accounts, credits, personal data or persistent results.</p></section>'+
 '<section><h2>Worked review and narration transcript</h2>'+d.review.map(p=>'<p>'+esc(p)+'</p>').join('')+smartAudio()+'<details><summary>Study references and evidence limits</summary><p>The IES guide grades spacing as moderate, retrieval with corrective feedback as strong and its two study-allocation recommendations as low evidence. These are design references, not endorsements or guarantees.</p><ul>'+d.sources.map(([label,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a></li>').join('')+'</ul></details></section>'+
 '<form id="smart-prediction"><h2>Prediction before seeing the questions</h2><p>Choose a prediction or skip it. Starting locks the selected value for this attempt; you will not see the items until then.</p><label>How many of six do you expect correct? '+smartSelect('prediction',[['','Skip prediction'],...Array.from({length:7},(_,i)=>[String(i),i+' of 6'])])+'</label><button type="submit">Start six checks</button><p id="smart-prediction-status" role="status"></p></form><p>'+link(studySmartRoute(other),'Start the other form instead')+'</p></div>');
 smartBindAudio();smartBindForm('smart-prediction',data=>{
  const raw=data.prediction,prediction=raw===''?null:typeof raw==='string'&&/^[0-6]$/.test(raw)?Number(raw):NaN;
  if(prediction!==null&&!Number.isInteger(prediction)){$('smart-prediction-status').textContent='Choose a valid prediction or skip.';return;}
  studySmartAttempt={formId,prediction};studySmartQuestions();
 });
}
function studySmartQuestions(){
 const attempt=studySmartAttempt;if(!attempt)return;
 stopStudySmartSpeech();const {formId,prediction}=attempt,items=studySmartPractice.forms[formId];
 view('<div class="study-smart">'+header('YTH-201 · prediction locked','Study Smart · Form '+formId)+'<section class="focus"><p>'+(prediction===null?'Prediction skipped.':'Predicted '+prediction+' of 6. Prediction locked for this attempt.')+'</p><p>Answer all six. Read each question, pause to recall or work out an answer on paper, then check the choices. No result appears before all choices are submitted.</p></section>'+
 '<form id="smart-questions">'+items.map((item,i)=>'<fieldset><legend>'+(i+1)+'. '+esc(item.q)+(item.critical?' (critical check)':'')+'</legend>'+item.choices.map((choice,j)=>'<label class="smart-choice"><input required type="radio" name="a'+i+'" value="'+j+'"> '+esc(choice)+'</label>').join('')+smartAudio()+'</fieldset>').join('')+'<button type="submit">Check six answers</button><p id="smart-answer-status" role="status"></p></form><button type="button" id="smart-abandon" class="alt">Abandon and start a fresh attempt</button></div>');
 smartBindAudio();$('smart-abandon').onclick=()=>{studySmartPage(formId);smartFocus();};
 smartBindForm('smart-questions',data=>{
  if(studySmartAttempt!==attempt)return;
  const answers=items.map((_,i)=>typeof data['a'+i]==='string'&&/^[0-3]$/.test(data['a'+i])?Number(data['a'+i]):null);
  const result=scoreStudySmart(formId,answers,attempt.prediction);
  if(!result){$('smart-answer-status').textContent='Complete all six checks before scoring.';return;}
  studySmartAttempt=null;studySmartResult(formId,result);
 });smartFocus();
}
function studySmartResult(formId,result){
 stopStudySmartSpeech();const cap=studySmartPractice.capstone,other=formId==='A'?'B':'A';
 const calibration=result.prediction===null?'Prediction skipped.':('Predicted '+result.prediction+' of 6; observed '+result.correct+' of 6. Signed gap: '+(result.gap>0?'+':'')+result.gap+' answers. Absolute gap: '+result.absoluteGap+' answers.');
 view('<div class="study-smart">'+header('Formative practice · no official grade',result.correct+' of 6 correct')+
 '<section class="focus" role="status"><p><b>'+(result.mastered?'Practice target met.':'Practice target not yet met.')+'</b> '+(result.critical?'Both critical checks passed.':'Review critical checks 1 and 5; total alone cannot meet the target.')+'</p><p>'+esc(calibration)+'</p><p>Accuracy and prediction error are separate. This is one unvalidated attempt; it is not a measure of general ability. Review missed concepts, then try a fresh related check after a delay.</p></section>'+
 result.review.map((x,i)=>'<section><h2>'+(i+1)+'. '+(x.correct?'Correct':'Review')+(x.item.critical?' · critical':'')+'</h2><p>'+esc(x.item.q)+'</p><p>Your answer: '+esc(x.chosen)+'</p><p><b>Correct answer:</b> '+esc(x.item.choices[x.item.a])+'</p><p>'+esc(x.item.why)+'</p>'+smartAudio()+'</section>').join('')+
 '<section><h2>Applied capstone · optional self-check</h2><p>'+esc(cap.prompt)+'</p><details><summary>Compare a worked example after trying</summary><p>'+esc(cap.sample)+'</p></details><p>Rate each criterion: 0 missing or incorrect; 1 partial; 2 complete and correct. Target at least 8 of 10 with criteria 2 and 4 both at 2. This is self-evaluation, not a grade.</p><form id="smart-rubric">'+cap.criteria.map((c,i)=>'<label>'+(i+1)+'. '+esc(c)+' '+smartSelect('r'+i,[['','Choose a rating'],['0','0 · Missing or incorrect'],['1','1 · Partial'],['2','2 · Complete and correct']]).replace('<select','<select required')+'</label>').join('')+'<button type="submit">Check my rubric</button><p id="smart-rubric-status" role="status"></p></form></section>'+
 '<div class="row"><button type="button" class="alt" id="smart-retry">Retry Form '+formId+' from the beginning</button>'+link(studySmartRoute(other),'Try Form '+other)+link('practice/'+studySmartCourse,'Return to starter checks')+'</div></div>');
 smartBindAudio();$('smart-retry').onclick=()=>{studySmartPage(formId);smartFocus();};
 smartBindForm('smart-rubric',data=>{
  const ratings=Array.from({length:5},(_,i)=>typeof data['r'+i]==='string'&&/^[0-2]$/.test(data['r'+i])?Number(data['r'+i]):null),score=scoreStudySmartRubric(ratings);
  $('smart-rubric-status').textContent=score?score.total+' of 10. '+(score.target?'Self-check target met.':'Revise the card; full credit is required on criteria 2 and 4.'):'Choose a rating for every criterion.';
 });smartFocus();
}
