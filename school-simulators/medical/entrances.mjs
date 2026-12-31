// Keep the university part of the Grand Lobby usable even when the shared
// game deployment still has the previous index. No scripts or remote assets.
const medical='/blueback-university/';
const surgery=medical+'surgery.html';
const academy='/simulation-lab/doctor-academy.html';
const gallery='/simulation-lab/';
const cards=[
  [surgery,'MEDICINE · SURGERY','Surgical Simulator','Choose a procedure, enter the 3D room or try a chart drill. Review each step afterward.','Choose a procedure'],
  [academy,'YOUNG LEARNERS · 3D','Doctor Academy','Explore the human body in 50 missions. Follow blood through the heart and see how the lungs exchange gases.','Start a mission'],
  [medical+'surgery-3d.html?procedure=cabg','MEDICINE · 3D','3D Operating Theatre','Explore a virtual bypass procedure with a 3D heart, instruments and guided steps.','Enter the theatre'],
  [medical+'cranial.html','MEDICINE · 3D','Cranial Simulator','Explore the skull and practice a seven-stage sequence with guided feedback.','Open the simulator'],
  [medical+'health.html#blood','HEALTH SCIENCES','Blood Tests','Explore a sample lab report and listen to explanations of common blood tests.','Read a report'],
  [medical+'health.html#ems','EMERGENCY MEDICINE','EMT and Paramedic','Work through simulated emergency calls and review your choices with recorded lessons.','Practice a call'],
  [medical+'health.html#house','HEALTH HISTORY','Doctor in the House','Listen to stories about the history of care at home and explore the questions that follow.','Listen to a lesson'],
  [gallery,'BLUEBACK UNIVERSITY','Simulation Gallery','Find the medical labs and explore the rest of the hands-on training rooms.','Browse all simulators']
];
const directory=[
  [medical,'MEDICAL LABS','Health courses, anatomy and clinical practice'],
  [surgery,'SURGICAL SIMULATOR','3D procedures and chart drills'],
  [academy,'DOCTOR ACADEMY','50 human body missions'],
  [gallery,'SIMULATION GALLERY','All hands-on training rooms']
];

export function patchLobby(html){
  // Never rebuild, serialize or replace the rest of the lobby.
  return html.replace(/<section id="university"[^>]*>[\s\S]*?<\/section>/, section=>{
    if(!section.includes('class="uni-cta"')||!section.includes('class="uni-grid"'))return section;
    const missing=cards.filter(([url])=>!section.includes('href="'+url+'"')).map(
      ([url,category,title,description,action])=>'<a class="uni-card" href="'+url+'"><small>'+category+'</small><strong>'+title+'</strong><span>'+description+'</span><em>'+action+' ▸</em></a>'
    );
    if(!section.includes('href="'+medical+'"')){
      section=section.replace('<div class="uni-cta">','$&<a class="uni-button" href="'+medical+'">Medical Labs →</a>');
    }
    // Keep enrollment and the original training cards. Use direct URLs for
    // visitors whose browsers still remember redirects to the old labs.
    return section.replace(/<div class="uni-grid">(?:<a class="uni-card uni-wide"[^>]*>[\s\S]*?<\/a>)?/,
      first=>first+missing.slice(0,2).join(''))
      .replace('<a class="uni-card" href="/osats">',first=>missing.slice(2).join('')+first)
      .replace('href="/ekg"','href="'+medical+'ekg.html#monitor"')
      .replace('href="/anatomy"','href="'+medical+'anatomy.html"')
      .replace('href="/operating-room"','href="'+medical+'operating-room.html"');
  }).replace(/<div class="uni-span"><h3>BLUEBACK UNIVERSITY<\/h3><ul>[\s\S]*?<\/ul>/,list=>{
    const missing=directory.filter(([url])=>!list.includes('href="'+url+'"')).map(
      ([url,title,description])=>'<li><a href="'+url+'">'+title+'</a><span>'+description+'</span></li>');
    return list.replace('</ul>',missing.join('')+'</ul>');
  });
}

export async function lobbyResponse(request,upstream){
  if(request.method!=='GET'||request.headers.has('range')||request.headers.has('upgrade'))return upstream(request);
  const headers=new Headers(request.headers);
  // Do not let an earlier cached page hide the new entrances.
  headers.delete('if-none-match');headers.delete('if-modified-since');
  const response=await upstream(new Request(request,{headers}));
  if(response.status!==200||!/^text\/html\b/i.test(response.headers.get('content-type')||''))return response;
  try{
    const original=await response.clone().text();
    const updated=patchLobby(original);
    if(updated===original)return response;
    const outgoing=new Headers(response.headers);
    for(const key of ['content-length','content-encoding','etag','last-modified','content-md5','digest'])outgoing.delete(key);
    outgoing.set('cache-control','no-store');
    return new Response(updated,{status:response.status,headers:outgoing});
  }catch{return response;}
}

export function addSchoolNavigation(html){
  if(!html.includes('class="school"'))return html;
  if(!html.includes('name="sx8-directory-only"')){
    // The station supports a non-floating page mode. Leave the narrator alone.
    html=html.replace('</head>','<meta name="sx8-directory-only" content="true">\n</head>');
  }
  if(!html.includes('/blueback-university/college.css')){
    html=html.replace('</head>','<link rel="stylesheet" href="/blueback-university/college.css">\n</head>');
  }
  if(!html.includes('href="/mandingo-wave-radio"')){
    html=html.replace('</footer>',' &middot; <a href="/mandingo-wave-radio">Mandingo Wave Radio</a></footer>');
  }
  html=html.replace(/<nav aria-label="Student links">[\s\S]*?<\/nav>/,nav=>{
    if(!nav.includes('href="/university-directory.html#labs"'))nav=nav.replace('</nav>','<a href="/university-directory.html#labs">Simulation labs</a></nav>');
    return nav.replace('<a href="/university-directory.html#labs">','<a id="bu-simulator-gallery" href="/university-directory.html#labs">');
  });
  if(!html.includes('id="bu-practice-links"')){
    const shortcuts=[[surgery,'Surgical Simulator'],[academy,'Doctor Academy'],[medical+'ekg.html#monitor','EKG monitor'],[gallery,'All simulators']];
    const links=shortcuts.map(([href,title])=>'<a href="'+href+'">'+title+'</a>').join('');
    html=html.replace(/<p class="actions">[\s\S]*?<\/p>/,p=>p+'<nav id="bu-practice-links" aria-label="Start a simulation">'+links+'</nav>');
  }
  // Some versions of the school page predate the recorded health courses.
  return html.replace(/<nav class="quick"[^>]*>[\s\S]*?<\/nav>/,nav=>{
    for(const [href,title] of [[gallery,'Hands-on simulator gallery'],...cards.slice(4,7).map(([path,,name])=>[path,name])]){
      if(!nav.includes('href="'+href+'"'))nav=nav.replace('</nav>','<a href="'+href+'">'+title+'</a></nav>');
    }
    return nav;
  });
}
