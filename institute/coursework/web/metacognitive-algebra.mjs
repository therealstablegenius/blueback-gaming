// Public formative practice only. No registrar, stored results, official grade or simulator dependency.
export const algebraPractice = {
 id:'BBU-ASMT-003-XCR-201', course:'XCR-201', version:'0.1.0-reserve',
 level:'Suggested grades 7–8 and beginning algebra learners · 20–25 minutes',
 prerequisites:'Signed-number arithmetic, distributive property, and keeping an equation balanced.',
 outcomes:['Locate the first invalid equality.','Expand a signed expression accurately.','Choose division of both sides as an equivalent alternative.','Solve a linear equation and confirm the solution.','Reject or revise a claim using substitution into the original equation.','Translate an equal-groups word problem into an equation and solve.'],
 review:'Try 3(z + 5) = 27. Predict before solving. Route 1: distribute the three to both terms, giving 3z + 15 = 27. Subtract 15 from both sides: 3z = 12. Divide by 3: z = 4. Route 2: divide both complete sides by 3: z + 5 = 9. Subtract 5: z = 4. Substitute into the original equality: 3(4 + 5) = 27. If someone wrote 3z + 5 = 27, identify that as the first invalid line; the multiplier reaches both terms. Confidence can guide our review, but the original equality checks our claim.',
 sources:[
  ['Common Core Grade 7 Expressions and Equations (partial alignment, 7.EE.A.1–2, 7.EE.B.3–4a)','https://www.thecorestandards.org/Math/Content/7/EE/'],
  ['IES/What Works Clearinghouse algebra teaching guide (April 2015, revised January 2019; recommendations vary in strength of evidence)','https://ies.ed.gov/ncee/wwc/practiceguide/20']
 ],
 forms:{
 A:[
  {id:'A1',objective:1,critical:true,q:'Line 1: −3(t − 2) = 18; line 2: −3t − 6 = 18; line 3: −3t = 24; line 4: t = −8. Which is the FIRST line not equivalent to the original equation?',choices:['Line 4','Line 3','Line 2','Line 1'],a:2,why:'Line 2 changes the solution set. −3 times −2 is +6, so the equivalent expansion is −3t + 6 = 18. Mark both products before checking later lines.'},
  {id:'A2',objective:2,q:'Which expression equals 4(2p − 3)?',choices:['8p − 12','8p − 3','6p − 12','8p + 12'],a:0,why:'Multiply each term: 4 × 2p = 8p and 4 × (−3) = −12. Write both products separately before combining.'},
  {id:'A3',objective:3,q:'Starting from −4(y + 5) = 12, divide both complete sides by −4. What equality remains?',choices:['y + 5 = 3','−4y + 5 = 12','y − 5 = −3','y + 5 = −3'],a:3,why:'The left factor cancels and 12 ÷ (−4) = −3. Divide each side as a whole and check the sign.'},
  {id:'A4',objective:4,q:'Solve 5(v − 4) = 35.',choices:['v = 7','v = 11','v = 3','v = −11'],a:1,why:'Divide by 5 to obtain v − 4 = 7, then add 4 to both sides. Check: 5(11 − 4) = 35. Do not stop after undoing only one operation.'},
  {id:'A5',objective:5,critical:true,q:'A learner estimates w = 6 for 6(w + 2) = 42. Which evidence-based revision works?',choices:['6(6 + 2) = 42, so keep 6','6 × 6 + 2 = 38, so the original cannot be solved','6(6 + 2) = 48, not 42; w = 5 gives 6(5 + 2) = 42','Keep 6 because it was the first prediction'],a:2,why:'Evaluate the original parentheses and multiplier. 48 is not 42, but 6(5 + 2) = 42. Confidence cannot replace substitution.'},
  {id:'A6',objective:6,q:'Three identical boxes each contain x markers and 2 pencils. There are 30 writing tools in total. Which equation and solution fit?',choices:['3(x + 2) = 30; x = 8','3x + 2 = 30; x = 8','3(x + 2) = 30; x = 10','x + 2 = 30; x = 28'],a:0,why:'Each box holds x + 2 tools. Divide 30 by 3 for 10 tools per box, then subtract the 2 pencils; 8 markers remain. Draw three groups of ten.'}
 ],
 B:[
  {id:'B1',objective:1,critical:true,q:'Line 1: −2(k + 5) = 14; line 2: −2k + 10 = 14; line 3: −2k = 4; line 4: k = −2. Which is the FIRST line not equivalent to the original equation?',choices:['Line 3','Line 2','Line 1','Line 4'],a:1,why:'−2 × 5 = −10, so line 2 must be −2k − 10 = 14. Later steps cannot repair that first change. Mark the multiplier and both terms.'},
  {id:'B2',objective:2,q:'Which expression equals −5(2r − 4)?',choices:['−10r − 20','−10r − 4','10r + 20','−10r + 20'],a:3,why:'−5 × 2r = −10r; −5 × (−4) = +20. Write the two signed products explicitly.'},
  {id:'B3',objective:3,q:'Starting from 6(n − 3) = −24, divide both complete sides by 6. What equality remains?',choices:['n − 3 = −4','n − 3 = 4','n + 3 = −4','6n − 3 = −24'],a:0,why:'The entire left side divided by 6 becomes n − 3; −24 ÷ 6 = −4. Check the sign and retain the expression inside the parentheses.'},
  {id:'B4',objective:4,q:'Solve −4(a + 2) = 20.',choices:['a = −5','a = −3','a = −7','a = 7'],a:2,why:'Divide by −4 to obtain a + 2 = −5, then subtract 2 from both sides. Check: −4(−7 + 2) = 20.'},
  {id:'B5',objective:5,critical:true,q:'A learner estimates s = 4 for 7(s − 1) = 28. Which evidence-based revision works?',choices:['7(4 − 1) = 28, so keep 4','7(4 − 1) = 21, not 28; s = 5 gives 7(5 − 1) = 28','7 × 4 − 1 = 27, so the original cannot be solved','Keep 4 because it was the first prediction'],a:1,why:'Check both candidates in the original parentheses. 21 is not 28; 7(5 − 1) = 28. A prediction is not proof.'},
  {id:'B6',objective:6,q:'Five identical model kits each contain x small blocks and 3 large blocks. There are 40 blocks in total. Which equation and solution fit?',choices:['5x + 3 = 40; x = 5','5(x + 3) = 40; x = 8','x + 3 = 40; x = 37','5(x + 3) = 40; x = 5'],a:3,why:'Each group holds x + 3 blocks. Divide 40 by 5 to get 8 per kit, then subtract 3. Five small blocks per kit is the answer; check 5(5 + 3) = 40.'}
 ]
 },
 capstone:{
  prompt:'A fictional workshop has eight equal supply bundles. Each contains z labels and 2 tabs, for 72 pieces altogether. Predict z privately, model the problem, solve by expanding and by dividing both sides, identify and repair the false line 8z + 2 = 72, then substitute into the original equation. Explain how the evidence changes your confidence. Use a table, written work, paper or spoken defense. Keep your work private; nothing is submitted here.',
  criteria:['Model: 8(z + 2) = 72 and meaning of z','Locate and repair the first incorrect equality','Two valid solution routes with intermediate steps','Substitute the result into the original equality','Compare your prediction with evidence; explain a next check'],
  sample:'After trying, compare: 8z + 16 = 72, 8z = 56, z = 7; or divide first to get z + 2 = 9, then z = 7. Verify 8(7 + 2) = 72.'
 }
};
export function scoreAlgebraPractice(form, answers, prediction=null){
 const items=Object.hasOwn(algebraPractice.forms,form)?algebraPractice.forms[form]:null;
 if(!items||!Array.isArray(answers)||answers.length!==items.length||
    !items.every((item,i)=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<item.choices.length)||
    (prediction!==null&&(!Number.isInteger(prediction)||prediction<0||prediction>items.length)))return null;
 const review=items.map((item,i)=>({item,correct:answers[i]===item.a,chosen:item.choices[answers[i]]}));
 const correct=review.filter(x=>x.correct).length;
 const critical=review.every(x=>!x.item.critical||x.correct);
 return {correct,total:items.length,critical,mastered:correct>=5&&critical,prediction,gap:prediction===null?null:prediction-correct,review};
}
export function scoreAlgebraCapstone(ratings){
 if(!Array.isArray(ratings)||ratings.length!==5||!Array.from({length:5},(_,i)=>ratings[i]).every(n=>Number.isInteger(n)&&n>=0&&n<=2))return null;
 const total=ratings.reduce((sum,n)=>sum+n,0);
 return {total,target:total>=8&&ratings[1]===2&&ratings[3]===2};
}
