// Level Zero game-specific rules, independent of the renderer/storage.
export const PROFILE_KEY = 'level-zero.profile.v2';
export const RECORD_KEY = 'level-zero.record.v2';
export const PALETTES = Object.freeze({skin:{deep:0x3f281c,warm:0x6b4430,bronze:0x955f3f,tan:0xb88360,light:0xd5a485},suit:{onyx:0x171a20,indigo:0x20364d,burgundy:0x63303b,forest:0x254d44},hair:{black:0x171315,brown:0x4e3427,gray:0x888487,bald:0}});
const ROLES = ['guardian','investigator','sentinel'];
const BUILDS = ['lean','sturdy','strong','muscular'];
const key = (object,v,fallback)=>Object.hasOwn(object,v)?v:fallback;
const chosen = (list,v,fallback)=>list.includes(v)?v:fallback;
export const HOWARD = Object.freeze({mode:'howard',name:'Howard Rice',role:'guardian',skin:'warm',suit:'onyx',hair:'black',build:'strong',height:178});
export function normalizeProfile(raw={}){
  if(raw?.mode!=='custom')return {...HOWARD};
  const name=String(raw.name??'').replace(/[\p{C}<>]/gu,'').trim().slice(0,28)||'The Architect';
  const h=Number(raw.height);
  return {mode:'custom',name,role:chosen(ROLES,raw.role,'guardian'),skin:key(PALETTES.skin,raw.skin,'warm'),suit:key(PALETTES.suit,raw.suit,'onyx'),hair:key(PALETTES.hair,raw.hair,'black'),build:chosen(BUILDS,raw.build,'strong'),height:Number.isFinite(h)?Math.min(200,Math.max(150,Math.round(h))):178};
}
export function freshRecord(){return {version:2,answers:{},victories:[],completed:[]};}
export function normalizeRecord(raw){
  const out=freshRecord();if(raw?.version!==2)return out;
  const levels=(a)=>Array.isArray(a)?[...new Set(a.filter(v=>Number.isInteger(v)&&v>=1&&v<=9))].sort((a,b)=>a-b):[];
  out.victories=levels(raw.victories);out.completed=levels(raw.completed);
  for(const [id,a] of Object.entries(raw.answers||{}))if(/^[1-9]-[12]$/.test(id)&&a&&Number.isInteger(a.attempts)&&a.attempts>=1)out.answers[id]={attempts:Math.min(999,a.attempts),mastered:!!a.mastered,first:!!a.first&&!!a.mastered&&a.attempts===1};
  return out;
}
export function answer(record,id,correct){
  if(!/^[1-9]-[12]$/.test(id))throw Error('Invalid question id');
  const prev=record.answers[id];if(prev?.mastered)return record;
  record.answers[id]={attempts:(prev?.attempts||0)+1,mastered:!!correct,first:!prev&&!!correct};return record;
}
export function victory(record,level){if(Number.isInteger(level)&&level>=1&&level<=9&&!record.victories.includes(level))record.victories.push(level);return record;}
export function complete(record,level){if(record.victories.includes(level)&&[1,2].every(q=>record.answers[level+'-'+q]?.mastered)&&!record.completed.includes(level))record.completed.push(level);return record;}
export function stats(record){const rows=Object.values(record.answers);return {mastered:rows.filter(r=>r.mastered).length,first:rows.filter(r=>r.first).length,defeated:record.victories.length,completed:record.completed.length};}
const intents=['advance','barrier','surge'];
export const TIPS=Object.freeze({advance:'Advance — a light strike interrupts the construct.',barrier:'Barrier — focus breaks the fictional shield.',surge:'Surge — guarding reflects its energy.'});
export function startBattle(level,profile,difficulty='standard'){
  if(!Number.isInteger(level)||level<1||level>9)throw Error('Invalid level');
  const max=10+(profile.role==='guardian'?2:0),hp=4+Math.ceil(level/2)+(difficulty==='assist'?-1:0);
  return {level,role:profile.role,difficulty,max,resolve:max,enemyMax:hp,enemy:hp,turn:0,intent:intents[(level-1)%3],status:'active',log:'The construct blocks the oath seal.'};
}
export function takeTurn(state,action){
  if(state.status!=='active'||!['strike','guard','focus'].includes(action))return state;
  let damage=0,hit=0,heal=0;const intent=state.intent;
  if(action==='strike'){damage=intent==='advance'?3:intent==='barrier'?1:2;damage+=state.role==='sentinel'?1:0;hit=intent==='surge'?3:intent==='barrier'?1:0;}
  if(action==='guard'){damage=intent==='surge'?4:1;hit=intent==='advance'?1:0;if(state.role==='guardian'&&intent==='surge')damage++;}
  if(action==='focus'){damage=intent==='barrier'?4:0;damage+=state.role==='investigator'&&intent==='barrier'?1:0;heal=intent==='surge'?0:1;hit=intent==='surge'?4:intent==='advance'?2:0;}
  if(state.difficulty==='assist')hit=Math.max(0,hit-1);
  const enemy=Math.max(0,state.enemy-damage);const resolve=Math.max(0,Math.min(state.max,state.resolve+heal)-(enemy?hit:0));const turn=state.turn+1;
  return {...state,enemy,resolve,turn,intent:intents[(turn+state.level-1)%3],status:enemy===0?'won':resolve===0?'lost':'active',log:(damage?('Construct integrity −'+damage+'. '):'')+(heal?'Resolve restored. ':'')+(hit&&enemy?'Resolve −'+hit+'. ':'')+(enemy===0?'The seal is free.':resolve===0?'Regroup and try again.':'The construct changes its stance.')};
}
