// Use exact existing lesson, replay engine, CSS diagram and scorer. No new course ID or storage.
const bridgeCourse='YTH-310',bridgeRoute='resources/YTH-310/bridge-evidence',bridgePracticeRoute='practice/YTH-310/bridge-check';
let bridgeDispose=null;
function leaveBridge(){if(bridgeDispose){bridgeDispose();bridgeDispose=null;}}
const bridgeList=items=>'<ul>'+items.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>';
function bridgePage(){
 const l=bridgeLessonData;
 view(link('course/'+bridgeCourse,'YTH-310 course')+' '+link('practice/'+bridgeCourse,'Starter practice')+
 header(bridgeCourse+' · Free STEM applied lesson · Reserve candidate',l.title)+
 '<section class="focus"><p>'+esc(l.audience)+' · About '+l.durationMinutes+' minutes.</p><h2>Before you begin</h2>'+bridgeList(l.prerequisites)+
 '<h2>What you will be able to do</h2>'+bridgeList(l.objectives.map(o=>o.text))+
 '<p>Start with a prediction on paper or in your mind. The replay and practice are ungraded and reset when you leave. No personal information or work is uploaded.</p></section>'+
 l.instruction.map(x=>'<section><h2>'+esc(x.heading)+'</h2><p>'+esc(x.text)+'</p></section>').join('')+
 '<section><h2>Hands-on investigation</h2><p>Use the original virtual deck, place and record the counters for all six trials. Alternative setups are unknown, not zero. The “same sheet” control is a nominal label: in a hypothetical follow-up plan, use fresh specimens with matched material and dimensions, not a reused damaged deck. The text table and controls provide equivalent information.</p><div id="bridge-replay-host"></div></section>'+
 '<section><h2>Reflect on your evidence</h2><p>'+esc(l.activeLearning.actions[4])+'</p><p>'+esc(l.activeLearning.actions[5])+'</p><p>'+esc(l.careerConnection.text||l.careerConnection)+'</p>'+
 link(bridgePracticeRoute,'Open separate formative check and capstone')+'</section>'+
 '<section><h2>Design references</h2><p>The supplied classroom records are from the existing YTH-310 plan; they are not measured physical bridge data.</p><ul>'+
 l.sources.filter(s=>s.url).map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a> · '+esc(s.alignment)+'</li>').join('')+
 '<li><a href="https://www.nextgenscience.org/pe/3-5-ets1-3-engineering-design" target="_blank" rel="noopener noreferrer">NGSS 3-5-ETS1-3</a> · Partial: match controls; actual test and failure observations are not performed.</li></ul><p>Not accreditation or certification. No physical solver or performance prediction is supplied.</p></section>');
 bridgeDispose=mountBridgeReplay($('bridge-replay-host'));
}
function bridgePracticePage(){
 const l=bridgeLessonData,p=l.transferPractice;
 view(link(bridgeRoute,'Return to bridge evidence lesson')+' '+link('practice/'+bridgeCourse,'Return to five starter checks')+
 header(bridgeCourse+' · Separate ungraded formative practice','Compare designs · Transfer practice')+
 '<section class="focus"><p>Try this new fictional case after the investigation. Target: six of seven correct and both critical items in one attempt. Retry after reviewing feedback; no grade, record or credit.</p>'+
 '<table><caption>New example records (counters)</caption><thead><tr><th scope="col">Design</th><th scope="col">Trial 1</th><th scope="col">Trial 2</th><th scope="col">Trial 3</th></tr></thead><tbody>'+
 Object.entries(p.records).map(([name,values])=>'<tr><th scope="row">'+esc(name)+'</th>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></section>'+
 '<section id="bridge-practice">'+form('bridge-transfer',p.items.map((q,i)=>'<fieldset><legend>'+esc((i+1)+'. '+q.prompt+(q.critical?' (critical check)':''))+'</legend>'+
 q.choices.map((choice,j)=>'<label><input required type="radio" name="bt'+i+'" value="'+j+'"> '+esc(choice)+'</label>').join('')+'</fieldset>').join(''),'Check transfer answers')+'<p id="bridge-practice-status" role="status"></p></section>'+
 '<section><h2>Applied capstone</h2><p>'+esc(l.capstone.task)+'</p><p>'+esc(l.capstone.scale)+'</p><p>Rate your evidence privately; keep notes offline.</p>'+
 form('bridge-rubric',l.capstone.rubric.map((q,i)=>select('br'+i,(i+1)+'. '+q.text,[['','Choose rating'],['0','0 · Missing or incorrect'],['1','1 · Partial'],['2','2 · Complete and accurate']],'').replace('<select','<select required')).join(''),'Check capstone self-review')+'<p id="bridge-rubric-status" role="status"></p></section>');
}
const bridgeReadChoices=(data,prefix,len,max)=>Array.from({length:len},(_,i)=>typeof data[prefix+i]==='string'&&new RegExp('^[0-'+max+']$').test(data[prefix+i])?Number(data[prefix+i]):null);
function bridgeSubmit(kind,data){
 if(kind==='bridge-transfer'){
  const answers=bridgeReadChoices(data,'bt',7,3),r=scoreTransfer(answers),l=bridgeLessonData;
  if(!r.complete){$('bridge-practice-status').textContent=r.feedback;return;}
  $('bridge-practice').innerHTML='<h2 id="bridge-result-title" tabindex="-1">'+r.total+' of 7 correct</h2><p role="status">'+(r.mastered?'Practice target met.':'Practice target not met. Review each explanation and both critical checks.')+'</p>'+
  l.transferPractice.items.map((q,i)=>'<p><strong>'+(i+1)+'. '+(r.correct[i]?'Correct':'Review')+'</strong> '+esc(q.prompt)+'<br>Your answer: '+esc(q.choices[answers[i]])+'<br>Correct answer: '+esc(q.choices[q.correctIndex])+'<br>'+esc(q.rationale)+'<br>Repair: '+esc(q.remediation)+'</p>').join('')+
  action('bridge-retry','Retry transfer practice');
  $('bridge-result-title').focus({preventScroll:true});
 }else{
  const r=scoreCapstone(bridgeReadChoices(data,'br',5,2));
  $('bridge-rubric-status').textContent=r.complete?r.total+' of 10. '+(r.mastered?'Self-check target met.':'Revise; criterion four must be complete.') :r.feedback;
 }
}
