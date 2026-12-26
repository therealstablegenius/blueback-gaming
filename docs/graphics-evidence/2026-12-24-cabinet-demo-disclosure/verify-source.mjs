// Read-only source assertions; does not launch the browser or touch any service.
import { readFileSync } from 'node:fs';
export function verify(html, stageCss, stageJs, app) {
  const results = [];
  function test(name, ok) { results.push({name,pass:Boolean(ok)}); }
  const readouts = html.match(/<div class="readouts">([\s\S]*?)<div class="canvas-frame">/)?.[1] || '';
  test('Persistent balance disclosure is real DOM text', /<span>DEMO CREDITS<br>NO CASH VALUE<\/span><strong id="balance">/.test(readouts));
  test('Balance, return and total bet remain distinct', ['balance','last-win','bet-display'].every(id => readouts.includes('id="'+id+'"')));
  test('Focus is default for cabinet', /if\(cab\)\{focus\(true\)/.test(stageJs));
  test('Focus hides old disclosures and not readouts in the named hide list', (()=>{const s=stageCss.match(/body\.focused :is\(([^)]*)\)\{display:none!important\}/)?.[1]||'';return ['.topbar','.side','footer','.intro'].every(x=>s.split(',').includes(x)) && !s.split(',').includes('.readouts');})());
  test('No direct focus readout hide rule found', !/\.focused[^{}]*\.readouts[^{}]*\{[^{}]*display\s*:\s*none/.test(stageCss));
  test('Restore affordance and Escape handler retained', stageJs.includes("on?'Restore':'Focus'") && stageJs.includes("e.key==='Escape'&&focused"));
  test('Receipt specifies demo units and retains existing fields', /LAST COMPLETED SPIN · DEMO CREDITS <span id="receipt-kind">/.test(html) && ['receipt-cost','receipt-return','receipt-net'].every(id=>html.includes('id="'+id+'"')));
  test('All four existing cabinet modes retained', ['classic','single','five','royale'].every(x=>html.includes('<option value="'+x+'"')));
  test('Changing status or balance does not replace persistent label', app.includes("$('balance').textContent=") && app.includes("msg('spin-status',") && !/querySelector\(['"]\.readouts['"]\)\.innerHTML/.test(app));
  test('Existing reduced motion branch retained', app.includes("matchMedia('(prefers-reduced-motion: reduce)').matches"));
  return results;
}

const get = p => readFileSync(new URL('../../../'+p, import.meta.url), 'utf8');
const results=verify(get('public/cabinet.html'),get('public/stage.css'),get('public/stage.js'),get('public/app.js'));
for(const r of results) console.log((r.pass?'PASS ':'FAIL ')+r.name);
if(results.some(r=>!r.pass)) process.exitCode=1;
