// BBU-ASMT-004: public formative content only; no user identity or stored score.
export const studySmartPractice=Object.freeze({
 id:'BBU-ASMT-004-YTH-201',course:'YTH-201',version:'0.1.0-reserve',
 level:'Ages 11–13 · about 20–25 minutes',
 prerequisites:'Subtract whole numbers, interpret a signed difference, use absolute value, and divide to find a mean.',
 outcomes:['Calculate prediction minus observed score and interpret its sign.',
 'Distinguish a signed gap from its absolute size.',
 'Compute mean absolute prediction error across a set of checks.',
 'Explain why opposite signed gaps can cancel without accurate predictions.',
 'Choose delayed retrieval with corrective feedback instead of recognition alone.',
 'Compare accuracy and calibration separately and plan a fresh retest.'],
 review:[
  'How well do I know this? Before seeing the questions, predict how many you might answer correctly. A prediction is a planning tool, not a grade. First try the question from memory, with your notes and choices covered if possible. Then use the choices to check your thinking. Compare the result to your prediction after the whole attempt.',
  'For a quiz, signed gap = predicted number correct minus observed number correct. A positive gap means you predicted more correct than you actually got; a negative gap means you predicted fewer. A zero gap means the two counts matched. Absolute gap counts how far apart they were, regardless of sign.',
  'Worked example: for three fictional eight-item checks, predictions were 6, 3 and 5, and observed results were 4, 5 and 5. Signed gaps are 6 − 4 = +2, 3 − 5 = −2 and 5 − 5 = 0. Absolute gaps are 2, 2 and 0. The mean signed gap is 0 but two predictions did not match. Mean absolute prediction error is (2 + 2 + 0) ÷ 3 = 4/3, about 1.33 answers correct. This is not mean absolute deviation around a distribution’s center.',
  'If a prediction and result differ, make a useful repair instead of judging yourself. Check the explanation, close the notes, and try explaining the concept or solving a fresh example from memory. Return after a delay; a second day is one possible classroom schedule, not an ideal spacing rule. Revisit key ideas later as well. Corrective feedback matters; repeated practice of the same visible choices alone does not show durable recall.',
  'Use two kinds of evidence: accuracy (how many correct) and calibration (the difference between the prediction and observed result). A better prediction can occur even if accuracy stays the same. Compare similar skills and conditions; these two unvalidated practice forms are related, not proven equally difficult. A single result cannot measure intelligence, overall ability, or long-term learning.'
 ],
 sources:[
  ['IES / What Works Clearinghouse, Organizing Instruction and Study to Improve Student Learning (September 2007; recommendations 1, 5b, 6a–b)','https://ies.ed.gov/ncee/wwc/PracticeGuide/1'],
  ['Common Core Grade 6 Number System (partial arithmetic alignment 6.NS.C.5, 6.NS.C.7c–d)','https://www.thecorestandards.org/Math/Content/6/NS/'],
  ['Common Core Grade 6 Statistics and Probability (partial data-summary alignment 6.SP.B.5a–c)','https://www.thecorestandards.org/Math/Content/6/SP/']
 ],
 forms:{
  A:[
   {id:'SSA1',objective:1,critical:true,q:'On a fictional eight-item check, the predicted score is 7 and the observed score is 4. What is the signed gap?',choices:['−3 answers','+3 answers','+11 answers','0 answers'],a:1,why:'Prediction minus observed is 7 − 4 = +3 answers. The learner predicted three more correct answers than they got. Write the subtraction in that order.'},
   {id:'SSA2',objective:2,q:'A learner predicts 3 correct, then gets 5 correct. What are the signed gap and its absolute size?',choices:['+2 and −2','−2 and −2','+2 and 2','−2 and 2'],a:3,why:'3 − 5 = −2. The absolute size is |−2| = 2 answers. The sign describes direction; absolute size cannot be negative.'},
   {id:'SSA3',objective:3,q:'Three fictional predictions are 5, 7, 4 and the observed results are 4, 4, 6. What is their mean absolute prediction error?',choices:['2 answers','2/3 of an answer','6 answers','0 answers'],a:0,why:'The gaps are +1, +3, −2. Their sizes are 1, 3, 2. Add to 6 and divide by three checks to obtain 2 answers. Do not average signed gaps.'},
   {id:'SSA4',objective:4,q:'For two checks, predictions are 6 and 2; observed results are both 4. The mean signed gap is 0. What does that show?',choices:['Both predictions matched exactly.','The learner got every question right.','Positive and negative gaps canceled; the mean absolute error is 2 answers.','The mean absolute error is 0.'],a:2,why:'The two gaps are +2 and −2, so the signed mean is 0, but both absolute gaps are 2. Show each difference before interpreting the mean.'},
   {id:'SSA5',objective:5,critical:true,q:'After studying cloud types, which plan best checks what you can recall after a delay?',choices:['Keep the answer visible and read it again until familiar.','Later, close the notes, explain a cloud type from a cue, then check and correct the explanation.','Only reread the items you got right.','Wait, then copy the answer before attempting it.'],a:1,why:'Retrieving an explanation without the answer present and then checking it gives evidence of recall. Delayed recall can reveal ideas needing another study session.'},
   {id:'SSA6',objective:6,q:'A learner predicts 6 and gets 4 out of 6. On a fresh related check later, the prediction is 5 and the score is 5 out of 6. What is a careful conclusion?',choices:['Only calibration improved.','The learner has proved long-term mastery.','The second check must be harder.','Observed accuracy rose by one and absolute gap fell from two to zero; keep checking comparable fresh items.'],a:3,why:'The scores change from 4 to 5; absolute gaps change from 2 to 0. The two observations do not establish equal difficulty, a cause, or lasting mastery.'}
  ],
  B:[
   {id:'SSB1',objective:1,critical:true,q:'On a fictional eight-item check, a learner predicts 4 correct and gets 6. What is the signed gap?',choices:['−2 answers','+2 answers','+10 answers','0 answers'],a:0,why:'Prediction minus observed is 4 − 6 = −2 answers. The learner predicted two fewer correct answers than they got.'},
   {id:'SSB2',objective:2,q:'A learner predicts 8 correct and observes 5 correct. What are the signed gap and its absolute size?',choices:['−3 and 3','+3 and −3','+3 and 3','−3 and −3'],a:2,why:'8 − 5 = +3. Its absolute size is |+3| = 3 answers. The magnitude remains nonnegative regardless of direction.'},
   {id:'SSB3',objective:3,q:'Three fictional ten-item predictions are 8, 5, 7 and observed results are 6, 9, 4. What is their mean absolute prediction error?',choices:['1/3 of an answer','3 answers','9 answers','0 answers'],a:1,why:'The signed gaps are +2, −4, +3; the sizes are 2, 4, 3. The mean size is (2 + 4 + 3) ÷ 3 = 3 answers.'},
   {id:'SSB4',objective:4,q:'For two checks, predictions are 7 and 3 and observed results are 4 and 6. A friend says the average signed gap of zero proves perfect prediction. Which response fits the evidence?',choices:['Yes, zero proves each prediction matched.','The second result cancels the first score itself.','The average absolute gap is 0.','The gaps +3 and −3 cancel; the average absolute gap is 3 answers.'],a:3,why:'Both predictions miss by three in opposite directions, so the signed mean is zero while the absolute mean is three. Retain both observations.'},
   {id:'SSB5',objective:5,critical:true,q:'After practicing fraction comparisons, which review gives useful evidence of your recall?',choices:['Later, try a fresh fraction comparison without notes, then check the reasoning and repair any error.','Reread the worked answer immediately and count recognition as recall.','Look at the solution first and copy it onto the fresh item.','Only repeat the exact visible answer until it looks familiar.'],a:0,why:'A delayed fresh retrieval attempt followed by correction gives evidence about the skill rather than familiarity with a visible answer. Keep reviewing important material over time.'},
   {id:'SSB6',objective:6,q:'On one check, predicted 6 and observed 4 out of 6; on a fresh related check later, predicted 4 and observed 4 out of 6. What changed?',choices:['Accuracy rose by two.','The new prediction matched, so overall ability is proven.','Observed accuracy stayed at four; absolute gap improved from two to zero. Keep practicing and comparing.','Absolute gap stayed at two.'],a:2,why:'Both observed counts are 4. The absolute gap changes from |6 − 4| = 2 to |4 − 4| = 0. More accurate prediction does not itself mean more answers correct.'}
  ]
 },
 capstone:{
  prompt:'On paper or aloud, design a fictional study feedback card. Three six-item checks have predictions 6, 3, 5 and observed scores 4, 4, 5. Write each signed and absolute gap and compute the mean absolute prediction error. Explain one targeted repair, choose a delayed fresh check and a later revisit, record the prediction before checking, and distinguish accuracy from calibration. Do not submit or include personal details.',
  sample:'Signed gaps +2, −1, 0; absolute gaps 2, 1, 0; mean absolute prediction error (2 + 1 + 0) ÷ 3 = 1 answer. After checking a missed concept, try a new example from memory on another day; compare the new prediction and observed score, keep both results and revisit the topic later. The card is a plan and worked example; it does not prove learning until a fresh check is performed.',
  criteria:['All three signed gaps are correct, with direction explained.','All three absolute gaps and mean absolute prediction error are correct, with units.','One targeted repair refers to the missed skill and corrective explanation.','Plan predicts before checking, uses a delayed fresh retrieval attempt, checks feedback and revisits later.','Explains accuracy and calibration separately and names a limitation of comparing checks.']
 }
});
export function scoreStudySmart(formId,answers,prediction=null){
 if(!Object.hasOwn(studySmartPractice.forms,formId))return null;
 const items=studySmartPractice.forms[formId];
 if(!Array.isArray(answers)||answers.length!==items.length||!items.every((item,i)=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<item.choices.length))return null;
 if(prediction!==null&&(!Number.isInteger(prediction)||prediction<0||prediction>items.length))return null;
 const review=items.map((item,i)=>({item,correct:answers[i]===item.a,chosen:item.choices[answers[i]]}));
 const correct=review.filter(r=>r.correct).length,critical=review.every(r=>!r.item.critical||r.correct);
 return {correct,critical,mastered:correct>=5&&critical,prediction,gap:prediction===null?null:prediction-correct,absoluteGap:prediction===null?null:Math.abs(prediction-correct),review};
}
export function scoreStudySmartRubric(ratings){
 if(!Array.isArray(ratings)||ratings.length!==5||!Array.from({length:5},(_,i)=>ratings[i]).every(v=>Number.isInteger(v)&&v>=0&&v<=2))return null;
 const total=ratings.reduce((n,v)=>n+v,0);
 return {total,target:total>=8&&ratings[1]===2&&ratings[3]===2};
}
