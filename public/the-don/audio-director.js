// Local prerecorded audio only. No speech synthesis, voice cloning or network TTS.
const SAFE_FILE=/^[a-z0-9][a-z0-9-]*\.mp3$/;
export function cleanManifest(raw={}) {
 const listed=new Set((Array.isArray(raw.files)?raw.files:[]).filter(f=>typeof f==='string'&&SAFE_FILE.test(f)));
 const cues=Object.create(null);
 for(const [line,file] of Object.entries(raw.cues||{})) if(typeof line==='string'&&listed.has(file)) cues[line]=file;
 return {files:listed,cues,music:listed.has(raw.music)?raw.music:null};
}
export function createAudioDirector({base=new URL('./narration/',import.meta.url),makeAudio=url=>new Audio(url),enabled=true,musicEnabled=true,onStatus=()=>{},now=()=>Date.now()}={}) {
 let manifest=cleanManifest(),voice=null,bed=null,ready=false,muted=false,suspended=false,age=0;
 const recent=new Map();let lastStatus='';
 const status=s=>{if(s!==lastStatus){lastStatus=s;onStatus(s)}};
 const asset=f=>new URL(f,base).href;
 const dispose=a=>{if(!a)return;try{a.pause();a.removeAttribute?.('src');a.load?.()}catch{}};
 const duck=()=>{if(bed)bed.volume=voice?.paused===false?.12:.30};
 function stopVoice(){age++;const hadVoice=!!voice;dispose(voice);voice=null;duck();if(hadVoice)status('Recorded audio ready.')}
 function stopMusic(){dispose(bed);bed=null}
 function install(raw){manifest=cleanManifest(raw);ready=true;status(manifest.files.size?'Recorded audio ready.':'Recorded audio is not installed; captions remain available.');return manifest.files.size}
 function beginMusic(){
   if(muted||suspended||!musicEnabled||!manifest.music)return false;
   if(!bed){bed=makeAudio(asset(manifest.music));bed.loop=true;bed.preload='auto';bed.volume=.30;
     const a=bed;a.addEventListener?.('error',()=>{if(bed===a)stopMusic()},{once:true})}
   duck();const a=bed;
   try{Promise.resolve(a.play()).catch(()=>{if(bed===a)status('Music could not start. Tap Music to retry.')})}catch{return false}
   return true;
 }
 function play(file,{force=false,interrupt=true,cooldown=0}={}){
   if(!ready||muted||suspended||!manifest.files.has(file)||(!enabled&&!force))return false;
   if(!interrupt&&voice)return false;
   const time=now();if(cooldown&&recent.has(file)&&time-recent.get(file)<cooldown)return false;
   stopVoice();const token=age,a=makeAudio(asset(file));voice=a;a.preload='auto';a.volume=1;
   const finish=()=>{if(token!==age||voice!==a)return;dispose(a);voice=null;duck();status('Recorded audio ready.')};
   a.addEventListener?.('ended',finish,{once:true});a.addEventListener?.('error',()=>{finish();status('A narration clip could not load. Captions remain available.')},{once:true});
   recent.set(file,time);if(recent.size>128)recent.delete(recent.keys().next().value);
   duck();try{Promise.resolve(a.play()).then(()=>{if(token===age&&voice===a){duck();status('Narration playing.')}}).catch(()=>{if(token===age&&voice===a){finish();status('Audio blocked. Tap Narrate or the sound control to retry.')}})}catch{finish();return false}
   return true;
 }
 function announce(line,opts={}){const file=manifest.cues[line];return file?play(file,{interrupt:false,cooldown:7000,...opts}):false}
 return {install,beginMusic,play,announce,stopVoice,stopAll(){stopVoice();stopMusic()},setNarration(v){enabled=!!v;if(!enabled)stopVoice()},setMusic(v){musicEnabled=!!v;if(!musicEnabled)stopMusic();else beginMusic()},suspend(){suspended=true;stopVoice();stopMusic()},resume(){suspended=false;beginMusic()},setMuted(v){muted=!!v;if(muted){stopVoice();stopMusic()}},get busy(){return !!voice},get ready(){return ready},get coverage(){return {files:manifest.files.size,cues:Object.keys(manifest.cues).length,music:!!manifest.music}}}
}
