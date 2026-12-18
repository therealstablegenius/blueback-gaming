import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

function revision(repo){
  let head=process.env.WORKERS_CI_COMMIT_SHA||process.env.GITHUB_SHA||process.env.CF_PAGES_COMMIT_SHA;
  if(!head)try{head=execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{}
  return /^[a-f0-9]{40}$/i.test(head||'')?head:null;
}
const digest=data=>createHash('sha256').update(data).digest('hex');
export function stamp(repo,out){
  const read=file=>readFileSync(join(out,file));
  const write=(file,data)=>writeFileSync(join(out,file),data);
  const commit=revision(repo),builtAt=new Date().toISOString();
  const controls={
    'casino-audio.js':['function bindVoice(btn)','function speak(text','function unlock()', 'window.BBAudio=',"voice?'on':'off'"],
    'stage.js':["BBAudio.bindVoice(host)","BBAudio.bindVoice($('voice'))"],
    'lobby.js':["BBAudio.bindVoice($('lobby-host'))"],
    'app.js':['if(await displayProof(result,p.commit))announce(result)','BBAudio.speak(phrase'],
    'casino-floor/floor.js':["BBAudio.bindVoice($('hallVoice'))","BBAudio.bindVoice($('floorVoice'))","BBAudio.bindVoice($('orioleVoice'))"],
    'casino-floor/rooms.js':["BBAudio.bind($('studioSoundBtn'))","BBAudio.speak(line,room)","$('studioTest').onclick"],
    'casino-floor/dominoes.js':['BBAudio?.speak(line'],
    'casino-floor/opening.js':['BBAudio.speak('],
    'slots.html':["BBAudio.bindVoice($('hostBtn'))"],
    'orbital.html':["BBAudio.bindVoice($('hostBtn'))"]
  };
  const pages=['index.html','room.html','cabinet.html','casino-floor/index.html','orbital.html','slots.html'];
  const scripts=[...Object.keys(controls).filter(f=>f.endsWith('.js')),'verify-audio.js','room.js','casino-floor/tv.js'];
  const files=[...new Set([...pages,...scripts,'verify-audio.html','verify-audio.css','ez-asides.js'])];
  const voices=readdirSync(join(out,'voice')).filter(f=>f.endsWith('.mp3')).sort().map(f=>'voice/'+f);
  const fingerprint=digest(JSON.stringify([...files,...voices].map(f=>[f,digest(read(f))])));
  const id=(commit||fingerprint).slice(0,12);
  for(const [file,markers] of Object.entries(controls)){
    const source=read(file).toString();
    for(const marker of markers)if(!source.includes(marker))throw Error('Missing audio control in '+file+' '+marker);
  }
  for(const file of scripts){
    const header='// Blueback Gaming build '+id+' | '+builtAt+' | /build.json\n';
    write(file,header+read(file));
  }
  for(const file of [...pages,'verify-audio.html']){
    let html=read(file).toString().replace('</head>','<meta name="blueback-build" content="'+id+'"></head>');
    for(const path of scripts){
      const src=file.startsWith('casino-floor/')&&path.startsWith('casino-floor/')?path.slice(13):'/'+path;
      html=html.replaceAll('src="'+src+'"','src="'+src+'?build='+id+'"');
    }
    if(file!=='verify-audio.html'){
      const badge='<a class="bb-build" href="/verify-audio.html" target="_blank" rel="noopener">Build '+id+' · Check audio</a>';
      html=html.replace('</body>',badge+'</body>');
      if(file==='slots.html'||file==='orbital.html')html=html.replace('</head>','<style>.bb-build{display:block;text-align:center;color:#f3d092;padding:15px}</style></head>');
    }
    write(file,html);
  }
  const sha256=Object.fromEntries([...files,...voices].map(f=>['/'+f,digest(read(f))]));
  write('build.json',JSON.stringify({id,commit,builtAt,fingerprint,controls,sha256},null,2)+'\n');
}
