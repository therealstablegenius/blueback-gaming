import {buildMedical,addSpeech} from './medical/build.mjs';
// Build only the browser-tested simulator assets, never the shared game build.
import '../institute/test/build-simkit-preview.mjs';
import {readFileSync,writeFileSync,readdirSync,copyFileSync,mkdirSync,rmSync} from 'node:fs';
import {buildCampus} from '../institute/coursework/build.mjs';
// Build public practice at a separate asset prefix; never include registrar data.
buildMedical();
const campus='dist-school-preview/campus';
rmSync(campus,{recursive:true,force:true});
mkdirSync(campus+'/casino-floor',{recursive:true});
copyFileSync('axiom0-casino/floor/practice.html',campus+'/casino-floor/practice.html');
buildCampus(campus,'');
rmSync(campus+'/casino-floor',{recursive:true,force:true});
// The legacy University landing imports this generated public course list.
// Keep it with the directory assets so both entry points can initialize.
const dir='dist-school-preview/casino-floor';
for(const file of ['doctor-academy.html','doctor-academy.css','doctor-academy.js','doctor-academy-data.js','doctor-academy-model.js'])copyFileSync('school-simulators/doctor-academy/'+file,dir+'/'+file);
const roster=JSON.parse(readFileSync('institute/SIMKIT-WORKFORCE.json','utf8')).workstreams;
const groups=[
 ['Aviation & aerospace',[['aircraft','Fixed-wing flight simulator'],['atc','Air traffic control · 3D traffic'],['aircraft-engine','Aircraft engine inspection'],['helicopter','Helicopter flight simulator'],['airplane-preflight','Aircraft walkaround']]],
 ['Transportation & equipment',[['cdl','Commercial vehicle walkaround'],['yard','Triple-bottom driving simulator'],['dump','Dump truck and heavy equipment'],['forklift','Forklift academy']]],
 ['Maritime operations',[['tugboat','Tugboat harbor decisions'],['maritime-duo','Cruise and cargo bridge']]],
 ['Engineering & trades',[['wind-turbine','Wind turbine safety'],['blacksmith','Decorative metalwork'],['construction','Construction safety'],['barber','Barber academy']]],
 ['Law & public service',[['law','Law and moot court'],['corrections','Corrections accountability']]],
 ['Finance & technology',[['broker','Paper trading'],['blockchain','Blockchain and ledger']]],
 ['Aquatics & animal care',[['swim','Swimming academy'],['zoo','Zoo and biosecurity']]],
 ['Learning & reasoning',[['metacognition','Evidence and calibration'],['metacognition_ops','Operational reasoning']]]
];
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const entries=groups.flatMap(g=>g[1]);
if(entries.length!==23||new Set(entries.map(x=>x[0])).size!==23)throw Error('Wrong public lab count');
const oldRoute=id=>{const path=roster.find(e=>e.id===id)?.route;if(!path)throw Error('Missing roster route '+id);const u=new URL(path,'https://bluebackgaming.com');const file=u.pathname.startsWith('/casino-floor/')?u.pathname.split('/').pop():u.pathname.slice(1)+'.html';return '/simulation-lab/'+file+u.search};
const primary={aircraft:'/simulation-lab/vehicle-practice.html?vehicle=aircraft',yard:'/simulation-lab/vehicle-practice.html?vehicle=triples',helicopter:'/simulation-lab/vehicle-practice.html?vehicle=helicopter'};
const route=id=>primary[id]||'/simulation-lab/practice3d.html?lab='+id;
const extras=[['Single-trailer truck','/simulation-lab/vehicle-practice.html?vehicle=single'],['Double-bottom truck','/simulation-lab/vehicle-practice.html?vehicle=doubles'],['ATC traffic replay','/simulation-lab/simkit-atc-replay.html'],['Detailed engine cutaway','/simulation-lab/engine-study.html'],['Detailed airframe observation','/simulation-lab/preflight-study.html']];
const cards=groups.map(([heading,rows])=>'<section><h2>'+escape(heading)+'</h2><div class="grid">'+rows.map(([id,title])=>'<a class="card" href="'+escape(route(id))+'"><span>'+escape(title)+'</span><span class="arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section>').join('');
const medicalLinks=[
 ['Medical Labs · all courses and simulators',''],['EKG patient monitor','ekg.html#monitor'],
 ['12-lead placement','ekg.html#leads'],['Troponin cases','ekg.html#troponin'],
 ['3D anatomy explorer','anatomy.html'],['Surgical Simulator','surgery.html'],
 ['3D operating theatre','surgery-3d.html?procedure=cabg'],['Operating Room','operating-room.html'],
 ['Guided craniotomy','surgery-focus.html'],['Seven-stage cranial simulator','cranial.html'],
 ['Blood Tests','health.html#blood'],['EMT and Paramedic','health.html#ems'],
 ['Doctor in the House','health.html#house'],['Instructor Howard','howard.html?course=MED-140']
];
const medicalCards='<section id="medical"><h2>Medical Labs</h2><div class="grid">'+medicalLinks.map(([title,path])=>'<a class="card" href="/blueback-university/'+escape(path)+'"><span>'+escape(title)+'</span><span class="arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section>';
const existing=[['Original anatomy lab','/casino-floor/anatomy.html'],['Original EKG lab','/casino-floor/ekg.html'],['Original operating room','/casino-floor/operating-room.html'],['Surgical skills','/osats'],['Kansas City 3D','/kc-3d'],['Truck driving','/diesel'],['Riverboat','/riverboat'],['Sky Run','/sky-run'],['Courtroom','/courtroom']];
writeFileSync(dir+'/index.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Blueback University virtual career and simulation training labs"><title>Blueback University | Simulation Laboratory</title><link rel="stylesheet" href="laboratory.css"></head><body><header class="top"><a href="https://bluebackgaming.com/university">BLUEBACK UNIVERSITY</a><a class="back" href="https://bluebackgaming.com/university-directory.html#directory">School courses</a></header><main><div class="hero"><p class="eyebrow">VIRTUAL LEARNING CAMPUS</p><h1>Simulation Laboratory</h1><p>Learn by doing. Explore 23 specialist training rooms and five bonus simulator configurations. Operate equipment, drive, fly, inspect 3D models and complete spatial tasks.</p><div class="stats"><strong>23<span>Specialist labs</span></strong><strong>8<span>Training areas</span></strong><strong>9<span>Existing campus entrances</span></strong></div></div>'+medicalCards+'<section><h2>Doctor Academy</h2><div class="grid"><a class="card" href="/simulation-lab/doctor-academy.html"><span>50 human body missions · narrated 3D explorer</span><span class="arrow" aria-hidden="true">↗</span></a></div></section>'+cards+'<section><h2>Additional vehicle & traffic simulations</h2><div class="grid">'+extras.map(([title,path])=>'<a class="card" href="'+escape(path)+'"><span>'+escape(title)+'</span><span class="arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section><section><h2>Existing campus simulators</h2><div class="grid">'+existing.map(([title,path])=>'<a class="card" href="https://bluebackgaming.com'+escape(path)+'"><span>'+escape(title)+'</span><span class="arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section><footer>Learning simulations are educational practice, not professional certification. No student records are collected in this laboratory.</footer></main></body></html>');
writeFileSync(dir+'/laboratory.css',':root{color-scheme:dark;--text:#eef7ff;--muted:#aabfd2;--accent:#83ead5;--line:#284455;--panel:#152b3e}*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;color:var(--text);background:#091929;line-height:1.5}a{color:inherit;text-decoration:none}a:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.top{display:flex;justify-content:space-between;gap:12px;padding:20px max(5%,calc((100% - 1180px)/2));border-bottom:1px solid var(--line);font-weight:700;font-size:.83rem;letter-spacing:.06em}.back{color:var(--accent);letter-spacing:0}main{max-width:1180px;padding:24px;margin:auto}.hero{padding:clamp(28px,7vw,80px);border:1px solid #2d5969;border-radius:24px;background:radial-gradient(ellipse at top right,#1e5364,#132a40 55%,#102239)}.eyebrow{color:var(--accent);font-size:.8rem;letter-spacing:.15em;font-weight:700}.hero h1{font-size:clamp(2.3rem,6vw,4.8rem);line-height:1.04;letter-spacing:-.04em;margin:10px 0 16px}.hero>p{max-width:650px;color:var(--muted)}.stats{display:flex;flex-wrap:wrap;gap:32px;margin-top:30px}.stats strong{font-size:2rem;color:var(--accent)}.stats span{display:block;font-weight:500;font-size:.8rem;color:var(--muted)}section{margin:34px 0}h2{font-size:1.35rem;margin:0 0 12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.card{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:22px;background:var(--panel);border:1px solid var(--line);border-radius:14px;min-height:75px;font-weight:650}.card:hover{border-color:var(--accent);background:#204158}.arrow{color:var(--accent)}footer{border-top:1px solid var(--line);padding:24px 0;color:var(--muted);font-size:.88rem}@media(max-width:500px){main{padding:12px}.top{padding:16px}.hero{padding:28px}.stats{gap:20px}.grid{grid-template-columns:1fr}}');
for(const file of readdirSync(dir).filter(x=>x.endsWith('-school.html'))){
 const p=dir+'/'+file;let s=readFileSync(p,'utf8');
 s=s.replace(/href="\/university-directory\.html#labs(?:\/[a-z-]+)?"/g,'href="/simulation-lab/"');
 // Old school routes still work; use same-worker paths when outside the custom domain.
 s=s.replace(/href="\/casino-floor\/([a-z-]+-school\.html)([^"]*)"/g,'href="/simulation-lab/$1$2"');
 if(file==='cdl-school.html'||file==='flight-school.html')s=s.replace('</nav>','<a href="/simulation-lab/vehicle-practice.html?vehicle=triples">Drive single, double &amp; triple rigs</a></nav>');
 writeFileSync(p,s);
}
writeFileSync(dir+'/school-entry.js',"// Simulator navigation only; no changes to courses, enrollment or records.\nfunction simLab(){if(location.hash==='#labs'||location.hash.startsWith('#labs/'))location.replace('/simulation-lab/');}\naddEventListener('hashchange',simLab);simLab();\n");
for(const file of ['index','doctor-academy','practice3d','vehicle-practice','engine-study','preflight-study','simkit-atc-replay']){
 const path=dir+'/'+file+'.html';
 writeFileSync(path,addSpeech(readFileSync(path,'utf8')));
}
for(const file of ['read-aloud.js','read-aloud.css'])copyFileSync('school-simulators/medical/'+file,dir+'/'+file);
console.log('School laboratory release: 23 specialist rooms and five bonus configurations; no restricted assets or game deployment.');
