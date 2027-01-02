// Fictional server-owned role / shift / task authority for the two-seat sandbox.
// No actual professional qualifications, real employer, external identity or money.
export const ROLES=Object.freeze([
  {id:'library-assistant',name:'Library assistant',venue:'Neighborhood library',x:1,z:1,task:'shelf-check',description:'Check the fictional reading room and organize returned books.'},
  {id:'parks-steward',name:'Parks steward',venue:'Community garden',x:5,z:1,task:'garden-check',description:'Check the fictional garden and mark shared areas ready.'},
  {id:'civic-clerk',name:'Civic meeting clerk',venue:'Community hall',x:3,z:3,task:'meeting-checklist',description:'Prepare a fictional meeting agenda checklist; no legal authority.'},
  {id:'court-observer',name:'Court observer',venue:'Practice courtroom',x:2,z:4,task:'hearing-observation',description:'Observe a fictional mock hearing and complete a learning checklist.'},
  {id:'sports-participant',name:'Sports participant',venue:'Community court',x:6,z:3,task:'practice-session',description:'Complete a fictional sports practice session.'}
].map(Object.freeze));
const get=id=>ROLES.find(x=>x.id===id);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const reject=code=>{throw Object.assign(new Error(code),{status:409,code});};
const check=(ok,code)=>{if(!ok)reject(code);};
const near=(p,r)=>Math.abs(p.x-r.x)+Math.abs(p.z-r.z)<=1;
const duration=60;
const tickOk=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER-1440;
export const newRoleState=()=>({application:null,shift:null,awards:[]});
export function validRoleState(s){
  if(!exact(s,['application','shift','awards'])||!Array.isArray(s.awards)||s.awards.length>ROLES.length||
    new Set(s.awards).size!==s.awards.length||!s.awards.every(id=>!!get(id)))return false;
  if(s.application!==null&&(!exact(s.application,['role','stage'])||!get(s.application.role)||!['pending','qualified'].includes(s.application.stage)))return false;
  if(s.shift===null)return true;
  const sh=s.shift;
  return !!s.application&&s.application.stage==='qualified'&&exact(sh,['role','start','end','completed'])&&sh.role===s.application.role
    &&tickOk(sh.start)&&tickOk(sh.end)&&sh.end===sh.start+duration&&typeof sh.completed==='boolean'
    &&(!sh.completed||s.awards.includes(sh.role));
}
export function canonicalRole(body){
  const {type,seq}=body??{};
  if(type==='role-apply'&&exact(body,['seq','type','role'])&&get(body.role))return {seq,type,role:body.role};
  if(['role-orient','role-shift-start','role-shift-end','role-resign'].includes(type)&&exact(body,['seq','type']))return {seq,type};
  if(type==='role-task'&&exact(body,['seq','type','task'])&&ROLES.some(r=>r.task===body.task))return {seq,type,task:body.task};
  return null;
}
export function roleCommand(state,cmd,position,tick){
  if(!tickOk(tick))throw Error('invalid game time');
  const s=structuredClone(state),current=s.application,active=s.shift&&s.shift.start<=tick&&tick<s.shift.end;
  switch(cmd.type){
    case 'role-apply':
      check(!current,'application_exists');s.application={role:cmd.role,stage:'pending'};break;
    case 'role-orient':
      check(current?.stage==='pending','no_pending_application');s.application.stage='qualified';break;
    case 'role-shift-start': {
      check(current?.stage==='qualified','orientation_required');check(!active,'shift_already_active');
      const r=get(current.role),today=tick%1440;
      check(today>=480&&today<=1020,'shift_window_closed');check(near(position,r),'wrong_venue');
      s.shift={role:r.id,start:tick,end:tick+duration,completed:false};break;
    }
    case 'role-task': {
      check(active,'no_active_shift');const r=get(s.shift.role);
      check(r.task===cmd.task,'task_not_permitted');check(near(position,r),'wrong_venue');check(!s.shift.completed,'task_already_completed');
      s.shift.completed=true;if(!s.awards.includes(r.id))s.awards.push(r.id);break;
    }
    case 'role-shift-end':check(!!s.shift,'no_shift');s.shift=null;break;
    case 'role-resign':check(!!current,'no_application');check(!active,'end_shift_first');s.application=null;s.shift=null;break;
    default:throw Error('unknown role command');
  }
  if(!validRoleState(s))throw Error('invalid role state');
  return s;
}
export function roleView(s,p,tick){
  const active=s.shift&&s.shift.start<=tick&&tick<s.shift.end;
  return {fictional:true,authority:'development-only',catalog:ROLES.map(r=>({...r,nearby:near(p,r)})),
    application:s.application,shift:s.shift?{...s.shift,status:active?'active':'expired'}:null,
    inventory:s.awards.map(role=>({id:'badge:'+role,type:'nontransferable-achievement',name:get(role).name+' practice badge'})),
    gameMinute:tick%1440,workWindow:'08:00–17:00 start; 60 game minutes per shift'};
}
