"""Build the standalone Azure study calendar page. No credentials or network access."""
import json, sys
from pathlib import Path
from microsoft_school import lessons
out = Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
data = json.dumps(lessons()).replace('<',r'\u003c')
page = r"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Study calendar | Blueback University</title>
<style>
body{margin:0;background:#f4f6fa;color:#10254b;font:17px/1.5 system-ui}
header{background:#10254b;color:white;border-bottom:5px solid #ffc554;padding:24px 6%;letter-spacing:.14em;font-weight:700}
main{max-width:850px;margin:auto;padding:3vw 6%}h1{font-size:clamp(32px,5vw,52px);line-height:1.1}
form{display:grid;gap:14px;padding:24px;background:white;border-radius:16px}
input,select,button{box-sizing:border-box;width:100%;min-width:0;font:inherit;border:1px solid #637391;border-radius:7px;padding:10px}
label,button{font-weight:650}button{background:#17489c;color:white;cursor:pointer}
li{padding:15px 0;border-bottom:1px solid #cad3e2}ol{padding-left:26px}small{display:block;margin-top:14px}
</style><header>BLUEBACK UNIVERSITY</header><main><h1>Your nine-week study calendar</h1>
<p>Choose a course and the day you want to start. Each week gets one all-day assignment in Outlook.</p>
<form><label for="course">Course</label><select id="course"></select>
<label for="start">First study day</label><input id="start" type="date" min="2020-01-01" max="2099-12-31" required>
<button>Download Outlook calendar (.ics)</button></form>
<small>Import the file into Outlook once. This planner runs on your device. It does not enroll you or record grades.</small>
<h2>Weekly assignments</h2><ol aria-live="polite"></ol></main>
<script>
const courses=DATA;
const course=document.querySelector('select'),start=document.querySelector('input'),list=document.querySelector('ol');
for(const id of Object.keys(courses).sort())course.add(new Option(id+' · '+courses[id][0],id));
course.value='DISC-100';
function clean(s){return s.replace(/[\\,;]/g,c=>'\\'+c)}
function fold(s){
 let line='',parts=[],encoder=new TextEncoder();
 for(const c of s){if(encoder.encode(line+c).length>75){parts.push(line);line=' '}line+=c}
 return [...parts,line].join('\r\n')
}
function render(){
 list.replaceChildren();
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Blueback University//Study//EN'];
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
 for(const [week,focus,task] of courses[course.value][1]){
  const day=start.value&&start.validity.valid?new Date(start.valueAsNumber+604800000*(week-1)).toISOString().slice(0,10):'';
  const li=document.createElement('li'),b=document.createElement('strong');
  b.textContent=focus+(day?' · '+day:'');li.append(b,document.createElement('br'),task);list.append(li);
  lines.push('BEGIN:VEVENT','UID:'+course.value+'-'+start.value+'-'+week+'@bluebackgaming.com','DTSTAMP:'+stamp,
  'DTSTART;VALUE=DATE:'+day.replaceAll('-',''),'TRANSP:TRANSPARENT','SUMMARY:'+course.value+' Week '+week+' - '+clean(focus),'DESCRIPTION:'+clean(task),'END:VEVENT');
 }
 return [...lines,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'
}
course.onchange=start.oninput=render;render();
document.querySelector('form').onsubmit=e=>{
 e.preventDefault();const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([render()],{type:'text/calendar;charset=utf-8'}));
 a.download=course.value+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
</script></html>"""
(out/'index.html').write_text(page.replace('const courses=DATA;', 'const courses='+data+';'),encoding='utf8')
