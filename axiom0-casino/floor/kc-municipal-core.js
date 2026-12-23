// Municipal Living City v1 — pure, local simulation. No clock, network, location or payment access.
function makeMunicipalCore() {
  const DAY=1440, WEEK=7*DAY, LIMIT=8, HORIZON=14*DAY;
  const rows=[
    ["animal","Animal Services (Animal Control)","Neighborhood Services","Ari Vale","animal welfare van",480,1020,45,["Responsible pet ownership","Lost pet reunification","Humane animal welfare"],"https://www.kcmo.gov/city-hall/departments/neighborhood-services/animal-services"],
    ["water","KC Water","KC Water","Dana Moss","utility service truck",420,960,60,["Water conservation","Public leak reporting","Water quality education"],"https://www.kcwater.us/about-us/"],
    ["parks","Parks & Recreation","Parks & Recreation","Jules Fern","park maintenance truck",420,960,45,["Trail upkeep","Park cleanliness","Recreation access"],"https://kcparks.org/"],
    ["works","Public Works","Public Works","Riley Stone","street maintenance truck",420,960,45,["Sidewalk care","Street repair","Safe crossings"],"https://www.kcmo.gov/city-hall/departments/public-works"],
    ["waste","Solid Waste","Public Works","Casey Reed","collection truck",360,900,45,["Recycling basics","Litter prevention","Collection education"],"https://www.kcmo.gov/city-hall/departments/public-works"],
    ["fire","Fire Department","KCFD","Morgan Ash","community education vehicle",480,1020,45,["Smoke alarm education","Emergency preparedness","Community fire safety"],"https://www.kcmo.gov/city-hall/departments/fire"],
    ["police","Police Department","KCPD","Taylor Brook","community outreach vehicle",480,1020,45,["Community outreach","Pedestrian safety","Neighborhood dialogue"],"https://www.kcpd.org/"]
  ];
  const catalog=Object.freeze(rows.map(([id,name,parent,guide,vehicle,begin,end,duration,topics,source])=>Object.freeze({id,name,parent,guide,vehicle,begin,end,duration,topics:Object.freeze(topics),source,sourceDate:"2026-12-23",synthetic:true})));
  const lookup=id=>catalog.find(d=>d.id===id);
  const validMinute=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-HORIZON;
  const dayStart=n=>Math.floor(n/DAY)*DAY;
  const minute=n=>n%DAY;
  const weekday=n=>Math.floor(n/DAY)%7<5; // simulation day zero is Monday; no system clock or timezone dependency
  // Historical civic replay; simulated day 0 is Monday December 21, 2026.
  const civicEvents=Object.freeze([
    Object.freeze({id:"holiday-waste-2026",date:"2026-12-25",reviewed:"2026-12-23",source:"https://www.kcmo.gov/Home/Components/Calendar/Event/6199/2230?sortn=EDate",fact:"Citywide Friday trash and recycling collection moves from December 25 to December 26.",synthetic:true}),
    Object.freeze({id:"budget-input-2026",date:"2026-12-05",reviewed:"2026-12-23",source:"https://www.kctv5.com/2026/12/05/kansas-city-asks-residents-help-set-budget-priorities-amid-140-million-shortfall/?outputType=amp",fact:"The City sought resident input on next year's budget amid a projected shortfall.",synthetic:true}),
    Object.freeze({id:"health-outreach-2026",date:"2026-12-15",reviewed:"2026-12-23",source:"https://www.publicnow.com/view/ACA61A4B7F63837ECFCC7C6F9DBCA72EDBF861FC",fact:"Health Department announced outreach ahead of Medicaid changes; the state determines eligibility.",synthetic:true})
  ]);
  const replayDay=n=>Math.floor(n/DAY);
  const serviceDay=(id,n)=>id==="waste"&&replayDay(n)===4?false:id==="waste"&&replayDay(n)===5?true:weekday(n);
  function civicContext(id,n) {
    if(!lookup(id)||!validMinute(n))return null;
    const day=replayDay(n);
    if(id==="waste"&&day<=5)return {...civicEvents[0],line:day===5?"Saturday catch-up in our simulated neighborhood. Keep the collection path clear.":day===4?"No collection today in this holiday replay. Friday collection moves to Saturday.":"Holiday reminder: Friday collection moves to Saturday."};
    if(day<7&&["parks","works","water"].includes(id))return {...civicEvents[1],line:"People have been talking about next year's city budget. In this simulation we keep basic services moving and listen to what residents need."};
    if(day<11&&["fire","police","animal"].includes(id))return {...civicEvents[2],line:"Neighbors have questions about upcoming health coverage changes. The public information page is kcmo.gov/medicaid; eligibility decisions belong to the state."};
    return null;
  }
  function crewAt(id,now) {
    const d=lookup(id);if(!d||!validMinute(now))return null;
    const context=civicContext(id,now);
    const m=minute(now),work=serviceDay(id,now)&&m>=d.begin&&m<d.end;
    let phase="off-duty";
    if(work) phase=m<d.begin+30?"briefing":m>=d.end-30?"return":m>=720&&m<750?"meal":"field-service";
    else if(serviceDay(id,now)&&m>=d.begin-30&&m<d.begin)phase="commute";
    return {id:"crew-"+id,guide:d.guide,vehicle:d.vehicle,phase,working:work,dialogue:work?(phase==="field-service"?(context&&Math.floor((m-d.begin)/60)%2===0?context.line:d.topics[Math.floor((m-d.begin)/60)%d.topics.length]):phase==="meal"?"Taking a meal break.":phase==="briefing"?"Preparing for the simulated shift.":"Finishing the simulated shift."):"Off duty in this simulation.",civicContext:context,synthetic:true};
  }
  function sessions(id,now) {
    const d=lookup(id);if(!d||!validMinute(now))return [];
    const out=[];
    for(let i=0;i<14;i++){const day=dayStart(now)+i*DAY;if(!weekday(day)||!serviceDay(id,day))continue;
      for(const m of [540,780]){const start=day+m;if(start>=now&&start<=now+HORIZON&&m>=d.begin+30&&m+d.duration<=d.end-30)out.push({id:id+":"+start,department:id,start,end:start+d.duration,guide:d.guide,vehicle:d.vehicle,synthetic:true});}}
    return out;
  }
  const empty=()=>({version:1,bookings:[]});
  // Reject malformed or oversized stored state instead of trusting arbitrary saved fields.
  function restore(raw) {
    if(!raw||raw.version!==1||!Array.isArray(raw.bookings)||raw.bookings.length>LIMIT)return empty();
    const out=[];
    for(const b of raw.bookings){if(!b||!lookup(b.department)||!validMinute(b.start)||!["reserved","cancelled","active","complete"].includes(b.status))continue;
      const s=sessions(b.department,b.start).find(x=>x.start===b.start);
      if(!s||b.id!==s.id||out.some(x=>x.id===s.id)||out.some(x=>["reserved","active"].includes(x.status)&&["reserved","active"].includes(b.status)&&x.start<s.end&&s.start<x.end))continue;
      out.push({...s,status:b.status});}
    return {version:1,bookings:out};
  }
  const fail=(state,reason)=>({ok:false,state,reason});
  function reserve(raw,id,start,now) {
    const state=restore(raw);if(!validMinute(now)||!validMinute(start))return fail(state,"invalid-time");
    const s=sessions(id,now).find(x=>x.start===start);if(!s)return fail(state,"unavailable");
    const kept=state.bookings.filter(b=>b.end>now&&["reserved","active"].includes(b.status));
    if(kept.some(b=>b.start<s.end&&s.start<b.end))return fail(state,"overlap");
    if(kept.length>=LIMIT)return fail(state,"capacity");
    return {ok:true,state:{version:1,bookings:[...kept,{...s,status:"reserved"}]},booking:s};
  }
  function cancel(raw,id,now) {
    const state=restore(raw),b=state.bookings.find(x=>x.id===id);
    if(!validMinute(now)||!b||b.status!=="reserved"||now>=b.end)return fail(state,"not-cancellable");
    return {ok:true,state:{version:1,bookings:state.bookings.map(x=>x.id===id?{...x,status:"cancelled"}:x)}};
  }
  function reschedule(raw,id,start,now) {
    const state=restore(raw),old=state.bookings.find(x=>x.id===id);
    if(!old||old.start===start||!validMinute(now)||now>=old.start||old.status!=="reserved")return fail(state,"not-reschedulable");
    const attempt=reserve({version:1,bookings:state.bookings.filter(x=>x.id!==id)},old.department,start,now);
    return attempt.ok?attempt:fail(state,attempt.reason);
  }
  function reminder(raw,now) {
    if(!validMinute(now))return [];
    return restore(raw).bookings.filter(b=>b.status==="reserved"&&b.start>=now&&b.start-now<=10).map(b=>({id:b.id,minutes:b.start-now,guide:b.guide}));
  }
  // This pass has no verified route or scene adapter. Fail closed: a booking cannot start a ride.
  function start(raw,id,now) {
    const state=restore(raw),b=state.bookings.find(x=>x.id===id);
    if(!validMinute(now)||!b||b.status!=="reserved"||now<b.start||now>=b.end)return fail(state,"outside-session");
    return fail(state,"route-not-verified");
  }
  return {catalog,civicEvents,civicContext,crewAt,sessions,empty,restore,reserve,cancel,reschedule,reminder,start};
}
export const Municipal = makeMunicipalCore();
