// Optional public CORE-140 work sample. All records are fictional; state lives only in memory.
export const careerSpreadsheet={
 id:'BBU-CAREER-CORE-140-001',course:'CORE-140',version:'0.1.0-reserve',
 title:'Spreadsheet quality check: a stockroom handoff',
 level:'Adult career readiness and secondary learners (suggested age 14+) · 25–30 minutes',
 prerequisites:'Read a two-column table; add and divide whole numbers; identify a file, row and column. No spreadsheet account or software required.',
 outcomes:[
  'Preserve a source file and create a distinct working copy.',
  'Sort complete records while preserving item ID, label and numeric count.',
  'Calculate and cross-check a total and average, then reconcile a documented correction.',
  'Distinguish a missing or non-numeric count from zero; stop an unsupported handoff.',
  'Prepare an evidence-based handoff and explain the checks in an interview.'
 ],
 original:[
  {id:'A',item:'Blue folders',count:12},{id:'B',item:'White notebooks',count:7},
  {id:'C',item:'Black pens',count:15},{id:'D',item:'Yellow labels',count:6}
 ],
 recount:{id:'B',count:11,source:'Fictional recount slip R-01: B · White notebooks · 11 counted. Other records unchanged.'},
};
careerSpreadsheet.original.forEach(Object.freeze);Object.freeze(careerSpreadsheet.original);Object.freeze(careerSpreadsheet.recount);
const careerOriginal=()=>careerSpreadsheet.original.map(r=>({...r}));
const careerInteger=v=>Number.isInteger(v)&&v>=0&&v<=999;
export function spreadsheetStats(rows){
 if(!Array.isArray(rows)||rows.length!==4||new Set(rows.map(r=>r?.id)).size!==4||
  !Array.from(rows).every(r=>careerSpreadsheet.original.some(o=>o.id===r?.id&&o.item===r.item)&&careerInteger(r.count)))return null;
 const total=rows.reduce((n,r)=>n+r.count,0);return {total,average:total/rows.length};
}
export function newSpreadsheetWork(){return {stage:'original',rows:null,prediction:null,recountApplied:false,sorted:false,sortDirection:null,verified:false};}
// Each action is a bounded transaction. Incorrect input produces an explanation, not a partial edit.
export function spreadsheetAction(state,type,value){
 const no=message=>({state,ok:false,message}),yes=(next,message)=>({state:next,ok:true,message});
 if(!state||typeof state!=='object')return no('Create a fresh working copy.');
 if(type==='copy'&&state.stage==='original')return yes({...state,stage:'copy',rows:careerOriginal()},'Working copy created; the original is unchanged. Check all four records.');
 if(type==='sort'&&['copy','corrected','sorted'].includes(state.stage)&&spreadsheetStats(state.rows)){
  if(value!=='ascending'&&value!=='descending')return no('Choose a sort direction.');
  const rows=state.rows.map(r=>({...r})).sort((a,b)=>(value==='ascending'?a.count-b.count:b.count-a.count)||a.id.localeCompare(b.id));
  return yes({...state,rows,sorted:state.recountApplied,sortDirection:value,stage:state.recountApplied?'sorted':'copy'},'Entire rows moved together. Check the ID and item name beside every count.');
 }
 if(type==='predict'&&state.stage==='copy'&&spreadsheetStats(state.rows)){
  if(!careerInteger(value))return no('Enter a whole-number prediction from 0 to 999.');
  return yes({...state,prediction:value},'Prediction recorded for this attempt. Use the source slip to make the correction.');
 }
 if(type==='correct'&&state.stage==='copy'&&spreadsheetStats(state.rows)){
  if(state.prediction===null)return no('Predict the revised total before changing the copy.');
  if(value?.id!==careerSpreadsheet.recount.id||value?.count!==careerSpreadsheet.recount.count)return no('Not applied. Compare the record ID and count to recount slip R-01. Do not change other records.');
  const rows=state.rows.map(r=>r.id===value.id?{...r,count:value.count}:{...r});
  return yes({...state,rows,stage:'corrected',recountApplied:true,sorted:false,sortDirection:null},'Recount applied to B only. Sort the corrected complete records next.');
 }
 if(type==='verify'&&state.stage==='sorted'&&state.recountApplied&&state.sorted){
  const stats=spreadsheetStats(state.rows);
  if(!stats||!careerRecordsValid(state))return no('Hold the handoff: source records are incomplete or inconsistent.');
  if(value?.total!==stats.total||value?.average!==stats.average)return no('Not verified. Add all four corrected counts; divide by four. Check that the recount changed the original total by four.');
  return yes({...state,stage:'verified',verified:true},'Audited work sample ready. The original total is 40; the corrected total is 44, average 11 per record. Your prediction was '+state.prediction+'. Compare the difference and explain your checks.');
 }
 return no('This action is not available yet. Complete the preceding step; missing evidence must not be treated as zero.');
}
function careerRecordsValid(state){
 if(!spreadsheetStats(state.rows)||!['ascending','descending'].includes(state.sortDirection))return false;
 return state.rows.every((r,i)=>r.count===(r.id==='B'?11:careerSpreadsheet.original.find(o=>o.id===r.id)?.count)&&(!i||(state.sortDirection==='ascending'?state.rows[i-1].count<=r.count:state.rows[i-1].count>=r.count)));
}
export function spreadsheetHandoff(state){
 if(state?.stage!=='verified'||!state.verified||!state.sorted||!state.recountApplied||
    !careerRecordsValid(state))return null;
 return 'Fictional stockroom working copy · R-01: B White notebooks 7 → 11. Four rows preserved; corrected total 44; average 11 per item row. Checks: direct addition and original total + 4; identifiers stayed attached when sorted '+state.sortDirection+'. Original retained. No real workplace data.';
}
// Instruction, public formative keys and self-check rubric (not private graded assessment).
careerSpreadsheet.sections=[
 {title:'1. Source of truth · 5 minutes',body:'The stockroom supervisor needs a trustworthy count sheet, not just a neat table. Each record has three linked fields: item ID, item label and count in units. Row 1 contains headings; rows 2–5 hold records. C3 is the original B count. A1:C5 is the full rectangular range, while C2:C5 is only the count data. A colon connects inclusive endpoints. Keep the received version Stock-v1 unchanged. Make a named working copy, Stock-v2, and retain a short change note. Never silently replace a source file or collect people’s details.'},
 {title:'2. Audit by arithmetic · 5 minutes',body:'A12, B7, C15 and D6 means 12 + 7 + 15 + 6 = 40 units. In a spreadsheet, =SUM(C2:C5) should give 40; =AVERAGE(C2:C5) gives 10 because four numeric records are counted. Formula results update when referenced numbers change. Check by independent addition and division, not merely rereading the formula. Zero is a known measured count; blank or unknown is not. SUM can skip empty or text cells and still return a plausible partial number; AVERAGE can omit invalid cells rather than divide by the expected four. If any count is not verified and numeric, mark HOLD and request evidence instead of declaring completeness.'},
 {title:'3. Correct and sort · 5 minutes',body:'Fictional authorized recount slip R-01 says only B White notebooks was 11, not 7. Predict the new total: 40 + (11 − 7) = 44; mean = 44 ÷ 4 = 11. Correct B in the working copy, never Stock-v1. Now sort complete data rows by count from low to high, keeping the header fixed: D Yellow labels 6, B White notebooks 11, A Blue folders 12, C Black pens 15. Sorting just counts can break the associations; an unchanged sum and average will not detect that error. Verify every ID, label, count and row against the source plus the correction. After sorting, locate records using their IDs, not their old cell addresses. Use the workbench to act on the copy. It models these bounded spreadsheet operations, not a general formula engine.'},
 {title:'4. Handoff · 5 minutes',body:'A reliable work sample identifies the original and working versions, exact correction and supporting evidence, formula range and independent arithmetic, checked ordering and limitations. Example: Stock-v1 retained; Stock-v2 changed B White notebooks 7 to 11 using fictional slip R-01. Four item records checked; 44 units, average 11. Sorted whole rows ascending. Reproduce from source plus recount, sum C2:C5, divide by four and verify each association. O*NET describes inventory and office clerk tasks such as checking and communicating discrepancies. You can explain this method in a mock interview; it is not real workplace experience or a qualification. Compare your prediction with evidence and name what could disprove it.'}
];
careerSpreadsheet.sources=[
 ['Northstar Digital Literacy revised complete standards, Excel skills 6, 8, 10, 14, 15 (November 2024 revision; partial design alignment)','https://assets.digitalliteracyassessment.org/static/main_website/docs/NDL-standards-current.77331164519f.pdf#page=10'],
 ['LibreOffice Calc Help · SUM','https://help.libreoffice.org/latest/en-GB/text/scalc/01/func_sum.html?DbPAR=CALC'],
 ['LibreOffice Calc Help · statistical functions, AVERAGE','https://help.libreoffice.org/latest/en-US/text/scalc/01/04060184.html?DbPAR=SHARED3&System=WIN'],
 ['Microsoft Support · Sort data in a range or table in Excel','https://support.microsoft.com/en-us/excel/sort-data-in-a-range-or-table-in-excel'],
 ['O*NET OnLine · Shipping, Receiving, and Inventory Clerks (43-5071.00), updated 2026','https://www.onetonline.org/link/summary/43-5071.00'],
 ['O*NET OnLine · Office Clerks, General (43-9061.00), updated 2026','https://www.onetonline.org/link/summary/43-9061.00']
];
const careerCase='Four fictional rows: E Envelopes 8, F Clips 14, G Markers 4, H Tape 10. Recount only G = 8. ';
careerSpreadsheet.questions=[
 {q:careerCase+'Which formula references exactly the original four count cells in column C rows 2–5, and no extra cell?',choices:['=SUM(C2:C4)','=SUM(C2:C5)','=SUM(C3:C5)','=SUM(C2:C6)'],a:1,why:'C2 through C5 includes four data cells; another range can omit or add cells. Review cell addresses and inclusive endpoints.'},
 {q:careerCase+'Before editing, predict the corrected total and average.',choices:['36 and 9','40 and 8','40 and 10','32 and 8'],a:2,why:'Original 8 + 14 + 4 + 10 = 36. Recount adds 4, so 40 ÷ 4 = 10. Work the delta and all four records.'},
 {q:'A coworker sorts just the count column. The total is unchanged. Can the sheet be trusted?',choices:['Yes, the sum agrees','Yes, sorting never changes identity','Only if the average differs','No, IDs and labels may have wrong counts; restore and sort whole rows'],a:3,critical:true,why:'A sum cannot check which count belongs to which ID. Compare all complete rows with the source; restore the copy and sort complete records.'},
 {q:careerCase+'Which record should change after sorting?',choices:['The record with ID G regardless of row number','Always original row 4','The highest count','Any row currently showing 4'],a:0,why:'The source slip identifies G, not a cell location. Find the ID and label before editing.'},
 {q:'With corrected G = 8, H Tape is blank. E is 8 and F is 14. A formula returns 30. What should the handoff say?',choices:['Complete: total 30, H is zero','HOLD: report partial result, identify missing H and request a verified count','Complete: estimate H as 10','Delete H and mark complete'],a:1,critical:true,why:'Unknown is not zero. Three known counts sum to 30, not a verified four-record total. Mark HOLD until the missing source value is checked.'}
];
careerSpreadsheet.capstone={
 prompt:'Independent transfer: fictional records J Journals 9, K Cartridges 3, L Labels 12, M Dividers 8. Recount slip says K = 7. On paper or in a local tool, preserve v1 and name v2. Predict the change, correct the copy, sort complete rows ascending and check sum and average with both formula range and arithmetic. If M is blank instead of known, report the partial total and decide whether to HOLD. Write or say a two-sentence mock interview handoff with checks and limitations; do not use real workplace or personal information.',
 sample:'Original 9+3+12+8 = 32, mean 8. K correction adds 4; new total 36, mean 9. Sorted K7, M8, J9, L12 with all labels preserved. The expected SUM(C2:C5) is 36 and AVERAGE(C2:C5) is 9; arithmetic agrees. If M is blank, the other three known counts total 28; HOLD and request M verification. Example handoff: I preserved v1 and corrected K in v2 using the fictional recount, then verified four complete records and reproduced the 36-unit sum. I would flag any missing count before sharing as complete.',
 criteria:['Retains original version and names the working copy with documented source correction','Preserves all IDs, labels and exact counts after ascending sort (critical)','Computes delta, sum and mean using independent checks','Reports partial known total and HOLD for missing M without guessing (critical)','Communicates reproducible method, range, evidence and limitation']
};
export function scoreCareerCheck(answers){
 const items=careerSpreadsheet.questions;
 if(!Array.isArray(answers)||answers.length!==items.length||!items.every((q,i)=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<q.choices.length))return null;
 const review=items.map((item,i)=>({item,correct:answers[i]===item.a,chosen:item.choices[answers[i]]}));
 const correct=review.filter(x=>x.correct).length,critical=review.every(x=>!x.item.critical||x.correct);
 return {correct,critical,mastered:correct>=4&&critical,review};
}
export function scoreCareerRubric(ratings){
 if(!Array.isArray(ratings)||ratings.length!==5||!Array.from({length:5},(_,i)=>ratings[i]).every(n=>Number.isInteger(n)&&n>=0&&n<=2))return null;
 const total=ratings.reduce((sum,n)=>sum+n,0);return {total,target:total>=8&&ratings[1]===2&&ratings[3]===2};
}
