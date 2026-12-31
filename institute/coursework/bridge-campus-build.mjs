// Build-time adapter for the already-reviewed standalone handoff, not a second lab engine.
// All runtime content stays in the existing allowlisted campus JavaScript asset.
import {readFileSync} from 'node:fs';
const handoff=name=>readFileSync(new URL('./lesson-handoffs/yth-310-bridge-evidence/'+name,import.meta.url),'utf8');
const replaceOne=(s,a,b)=>{
 if(s.split(a).length!==2)throw Error('Bridge handoff adapter anchor changed: '+a);
 return s.replace(a,b);
};
export function bridgeCampusBundle(){
 const lesson=JSON.parse(handoff('lesson.json'));
 if(lesson.id!=='BBU-LESSON-YTH-310-W3-W6-01'||lesson.parentCourseId!=='YTH-310')throw Error('Bridge lesson identity mismatch');
 const html=handoff('lab.html');
 const style=html.match(/<style>([\s\S]*?)<\/style>/)?.[1];
 const body=html.match(/<main>([\s\S]*?)<\/main>/)?.[1];
 let script=html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
 if(!style||!body||!script)throw Error('Bridge handoff sections missing');
 // Shadow DOM keeps the original diagram and its scoped CSS from affecting school/global styles.
 const scopedStyle=style.replace(':root{',':host{display:block;').replace('body{',':host{').replace(/\bmain\{/g,'.bridge-inner{');
 const markup='<style>'+scopedStyle+'</style><div class="bridge-inner">'+
   replaceOne(body,'<h1>Bridge Evidence Studio</h1>','<h2>Replay workspace</h2>')+'</div>';
 script=replaceOne(script,"import {createReplay} from './bridge-replay.mjs';","");
 script=replaceOne(script,'document.getElementById(id)','root.getElementById(id)');
 script=replaceOne(script,'const before=document.activeElement','const before=root.activeElement');
 // Original standalone remains intact. Mounted route disposes the global listener and speech.
 script=replaceOne(script,"globalThis.addEventListener('pagehide',()=>{currentSpeech=null;try{speech.cancel()}catch{}});",'');
 script+='\nreturn ()=>{currentSpeech=null;try{speech?.removeEventListener("voiceschanged",voiceAvailable);speech?.cancel()}catch{}};\n';
 const {id,parentCourseId,title,audience,durationMinutes,prerequisites,objectives,instruction,activeLearning,careerConnection,sources,transferPractice,capstone}=lesson;
 const publicLesson={id,parentCourseId,title,audience,durationMinutes,prerequisites,objectives,instruction,activeLearning,careerConnection,sources:sources.filter(s=>s.url),transferPractice,capstone};
 return '\nconst bridgeLessonData='+JSON.stringify(publicLesson)+';\n'+handoff('bridge-replay.mjs')+'\n'+handoff('assessment.mjs')+
  '\nfunction mountBridgeReplay(host){const root=host.attachShadow({mode:"open"});root.innerHTML='+JSON.stringify(markup)+';\n'+script+'}\n';
}
