// One isolated medical release. This is public practice content only.
// Explicit inputs keep unrelated files and registrar data out of the Worker.
import {readFileSync as read, writeFileSync as write, copyFileSync as copy, readdirSync, rmSync, mkdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
const src='public/blueback-university', floor='axiom0-casino/floor';
const here='school-simulators/medical', dest='dist-school-preview/medical';
const pages=['ekg','anatomy','health','surgery','surgery-3d','surgery-focus','cranial','operating-room','howard'];
const modules=[
  'anatomy-blind-dissection','anatomy-bridge','anatomy-controller','anatomy-landmark-patch',
  'anatomy-lessons','anatomy-pick','blueback-sim-addon','concepts','cranial-flight','cranial-model',
  'cranial-recorder-worker','cranial-review','cranial-training','ekg-bootstrap','ekg-electricity',
  'ekg-gauntlet','ekg-kit-mount','ekg-kit','ekg-troponin','expanded-catalog','extra','guide',
  'howard-desk','institute-catalog','institute-tests','lab-audio','operating-room-core',
  'operating-room-mpm','operating-room-worker','or-kit','or-procedures','problems','question-bank',
  'surgery-catalog','surgery-data','surgery-engine','surgery-howard','surgery-packs','surgery-three',
  'surgery-voice-plan','axiom0-io','axiom0-worklet'
];
const speech='<link rel="stylesheet" href="/blueback-university/read-aloud.css"><script type="module" src="/blueback-university/read-aloud.js"></script>';
export function addSpeech(html,medical=false){
  if(!html.includes('</head>'))throw Error('Missing document head');
  return html.replace('</head>',(medical?speech:speech.replaceAll('/blueback-university/','/simulation-lab/'))+'</head>');
}
export function buildMedical(){
  rmSync(dest,{recursive:true,force:true});
  for(const folder of ['audio','anatomy'])mkdirSync(join(dest,folder),{recursive:true});
  const put=(name,body)=>write(join(dest,name),body);
  const load=(root,name)=>read(join(root,name),'utf8');
  for(const name of ['campus.css','college.css','three.txt','meshoptimizer.txt','read-aloud.css','read-aloud.js'])copy(join(here,name),join(dest,name));
  put('index.html',addSpeech(load(here,'index.html'),true));
  for(const name of pages){
    const html=load(src,name+'.html').replace(/href="(?:https:\/\/bluebackgaming\.com)?\/institute"/g,'href="/university"');
    put(name+'.html',addSpeech(html,true));
  }
  for(const name of [...pages,'axiom0-io','lab-voice'])copy(join(src,name+'.css'),join(dest,name+'.css'));
  for(const name of [...modules,...pages]){
    let code=load(src,name+'.js');
    if(['anatomy','cranial','operating-room'].includes(name))code=code.replaceAll('../casino-floor/','./');
    if(name==='anatomy-bridge')code=code.replaceAll('/casino-floor/','/blueback-university/');
    put(name+'.js',code);
  }
  for(const [type,n] of [['voice',17],['howard',16]]){
    for(let i=1;i<=n;i++){
      const f='surgery-'+type+'-'+i+'.js';copy(join(src,f),join(dest,f));
    }
  }
  for(const name of ['surgery-heart.webp','troponin-study-guide.pdf','axiom0.wasm'])copy(join(src,name),join(dest,name));
  const clips=readdirSync(join(src,'audio')).filter(f=>/^[\w.-]+\.mp3$/.test(f));
  if(clips.length<244)throw Error('Incomplete health recordings: '+clips.length);
  for(const file of clips){
    const path=join(src,'audio',file);
    if(statSync(path).size<1024)throw Error('Empty recording: '+file);
    copy(path,join(dest,'audio',file));
  }
  // Build with the school's pinned Three.js. No dependency on the shared game bundle.
  const three='node_modules/three';
  copy(join(three,'build/three.module.min.js'),join(dest,'three.module.js'));
  const extras=['controls/OrbitControls','loaders/GLTFLoader','utils/BufferGeometryUtils','environments/RoomEnvironment','libs/meshopt_decoder.module'];
  for(const file of extras){
    const code=load(three,'examples/jsm/'+file+'.js')
      .replaceAll("from 'three'", "from './three.module.js'")
      .replaceAll("from '../utils/BufferGeometryUtils.js'", "from './BufferGeometryUtils.js'");
    if(/from ['"](?:three|\.\.\/)/.test(code))throw Error('Unexpected Three dependency: '+file);
    put(file.split('/')[1]+'.js',code);
  }
  const entry=load(floor,'anatomy-src.js').replaceAll(/\.\.\/\.\.\/node_modules\/three\/examples\/jsm\/\w+\//g,'./');
  put('anatomy-kit.js',entry);
  const manifest=load(floor,'anatomy/manifest.json'),systems=JSON.parse(manifest).systems;
  if(systems.length!==8)throw Error('Eight anatomy systems required');
  put('anatomy/manifest.json',manifest);
  for(const {file,bytes} of systems){
    if(!/^[a-z-]+\.glb$/.test(file))throw Error('Unexpected anatomy filename');
    const path=join(floor,'anatomy',file);
    if(statSync(path).size!==bytes)throw Error('Missing or incomplete anatomy asset: '+file);
    copy(path,join(dest,'anatomy',file));
  }
  console.log('Medical release:',pages.length,'pages,',clips.length,'recordings,',systems.length,'anatomy models.');
}
