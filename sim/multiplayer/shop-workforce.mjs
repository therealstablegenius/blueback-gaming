// Development-only shop consent and task authority. No payment, wallet, NPC
// mapping, public registration, or actual job. These are provisioned fixture seats.
export const SHOP=Object.freeze({id:'sim:corner-pilot',owner:'visitor-a',worker:'visitor-b',
  name:'Corner practice shop',role:'clerk',qualification:'retail-basics',x:5,z:1,task:'shelf-check'});
const DURATION=60, MIN_WORK=2;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const check=(condition,code,status=409)=>{if(!condition)throw Object.assign(new Error(code),{status,code});};
const tickOk=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER-1440;
const day=tick=>Math.floor(tick/1440);
const near=p=>Math.abs(p.x-SHOP.x)+Math.abs(p.z-SHOP.z)<=1;
export const newShopState=()=>({trained:false,application:false,employed:false,shift:null,lastCompletion:null});
export const shopShiftActive=(s,tick)=>!!s.shift&&s.shift.start<=tick&&tick<s.shift.end;
export const shiftsOverlap=(a,b)=>!!a&&!!b&&a.start<b.end&&b.start<a.end;
export function validShopState(s){
  if(!exact(s,['trained','application','employed','shift','lastCompletion'])||
     !['trained','application','employed'].every(k=>typeof s[k]==='boolean')||
     ((s.application||s.employed)&&!s.trained)||(s.application&&s.employed))return false;
  if(s.lastCompletion!==null){
    const c=s.lastCompletion;
    if(!s.trained||!exact(c,['day','start','completedAt'])||!tickOk(c.start)||!tickOk(c.completedAt)||
       c.day!==day(c.start)||day(c.completedAt)!==c.day||c.completedAt<c.start+MIN_WORK||
       c.completedAt>=c.start+DURATION||c.start%1440<480||c.start%1440>1020)return false;
  }
  if(s.shift===null)return true;
  const h=s.shift;
  return s.employed&&exact(h,['start','end'])&&tickOk(h.start)&&tickOk(h.end)&&h.end===h.start+DURATION&&
    h.start%1440>=480&&h.start%1440<=1020&&(!s.lastCompletion||day(h.start)>s.lastCompletion.day);
}
const COMMANDS=['shop-train','shop-apply','shop-withdraw','shop-hire','shop-resign','shop-release','shop-shift-start','shop-task','shop-shift-end'];
export function canonicalShop(b){
  if(!COMMANDS.includes(b?.type))return null;
  const keys=['seq','type','shop',...(b.type==='shop-task'?['task']:[])];
  if(!exact(b,keys)||b.shop!==SHOP.id||(b.type==='shop-task'&&b.task!==SHOP.task))return null;
  return {seq:b.seq,type:b.type,shop:SHOP.id,...(b.type==='shop-task'?{task:SHOP.task}:{})};
}
export function shopCommand(state,cmd,actor,players,roles,tick){
  check(tickOk(tick),'invalid_shop_clock');
  const s=structuredClone(state),owner=actor===SHOP.owner,worker=actor===SHOP.worker;
  const ownerOnly=['shop-hire','shop-release'].includes(cmd.type);
  check(ownerOnly?owner:worker,'shop_permission_denied',403);
  const blocked=players[SHOP.owner].blocked||players[SHOP.worker].blocked;
  const p=players[SHOP.worker],active=shopShiftActive(s,tick);
  // Consent can always be withdrawn/released, even if the other party blocks or leaves.
  if(!['shop-withdraw','shop-resign','shop-release','shop-shift-end','shop-train'].includes(cmd.type))
    check(!blocked,'shop_collaboration_unavailable');
  switch(cmd.type){
    case 'shop-train':check(!s.trained,'shop_training_complete');s.trained=true;break;
    case 'shop-apply':check(s.trained,'shop_training_required');check(!s.application&&!s.employed,'shop_application_unavailable');s.application=true;break;
    case 'shop-withdraw':check(s.application,'shop_no_application');s.application=false;break;
    case 'shop-hire':check(s.application&&!s.employed,'shop_consent_required');s.application=false;s.employed=true;break;
    case 'shop-resign':
    case 'shop-release':check(s.employed,'shop_no_employment');s.employed=false;s.shift=null;break;
    case 'shop-shift-start': {
      check(s.employed,'shop_no_employment');check(!active,'shop_shift_active');
      const civic=roles[actor].shift;
      check(!shiftsOverlap(civic,{start:tick,end:tick+DURATION}),'conflicting_civic_shift');
      check(tick%1440>=480&&tick%1440<=1020,'shop_window_closed');
      check(!s.lastCompletion||day(tick)>s.lastCompletion.day,'shop_already_completed_today');
      check(near(p),'shop_wrong_venue');s.shift={start:tick,end:tick+DURATION};break;
    }
    case 'shop-task':
      check(s.employed&&active,'shop_no_active_shift');check(near(p),'shop_wrong_venue');
      check(tick>=s.shift.start+MIN_WORK,'shop_task_too_early');
      check(!s.lastCompletion||day(tick)>s.lastCompletion.day,'shop_already_completed_today');
      s.lastCompletion={day:day(tick),start:s.shift.start,completedAt:tick};s.shift=null;break;
    case 'shop-shift-end':check(!!s.shift,'shop_no_shift');s.shift=null;break;
    default:throw Error('unknown shop command');
  }
  if(!validShopState(s))throw Error('invalid shop state');
  return s;
}
export function shopView(s,actor,players,tick){
  const worker=actor===SHOP.worker, blocked=players[SHOP.owner].blocked||players[SHOP.worker].blocked;
  // Application/employment are shared bilateral relationship state. Hide timing,
  // private training and completion evidence from the owner's view when blocked.
  const shared={application:s.application,employed:s.employed};
  return {fictional:true,authority:'development-only',shop:SHOP.id,role:SHOP.role,
    participant:worker?'applicant':'owner',collaborationAvailable:!blocked, ...shared,
    ...(worker?{trained:s.trained,nearby:near(players[actor])}:{}),
    ...((worker||!blocked)?{shift:s.shift?{...s.shift,status:shopShiftActive(s,tick)?'active':'expired'}:null,lastCompletion:s.lastCompletion}:{}),
    payroll:'held-no-ledger-authority',npcEmployment:'held-no-canonical-mapping'};
}
