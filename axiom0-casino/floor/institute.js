import { TRACKS, COURSES, PROGRAMS } from './institute-catalog.js';
import { classes, tracks } from '../bu-course-list.js';
import { studyPass, publicSite } from '../bu-study-pass.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = c => c === null || c === undefined ? 'Set at enrollment' : c === 0 ? 'Free' : (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const API = '/api/institute/';

async function api(path, data) {
  const init = data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
  const r = await fetch(API + path, { credentials: 'same-origin', redirect: 'error', cache: 'no-store', ...init });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}

const pass = studyPass(classes);
const courseById = id => classes.find(c => c.id === id);
const tabLinks = [...document.querySelectorAll('[role=tab]')];
const campus = '/university-directory.html';
const trackName = id => tracks.find(t => t.id === id)?.name;
const studyClass = $('#study-class');
const studyTrack = $('#study-track');

function render() {
  $('#tracks').innerHTML = tracks.map(t => {
    const list = classes.filter(c => c.track === t.id);
    const description = TRACKS.find(x => x.id === t.id)?.blurb || 'Algebra, Axiom0 and metacognitive thinking.';
    return `<article class="track">
      <h3>${esc(t.name)}</h3><p>${esc(description)}</p>
      <a href="#catalog/${t.id}">See ${list.length} classes <span aria-hidden="true">→</span></a>
    </article>`;
  }).join('');
  $('#certificate-list').innerHTML = PROGRAMS.map(p => `<article><h3>${esc(p.title)}</h3><p>${esc(p.blurb)}</p><p class="muted">${p.courses.map(id => esc(COURSES.find(c => c.id === id)?.title || id)).join(' + ')}</p><p><a href="/certificate?sample=${p.id.toLowerCase()}">See the certificate</a></p></article>`).join('');
  for (const select of [$('#filter'), studyTrack]) {
    select.replaceChildren(new Option('All programs', ''));
    for (const t of tracks) select.add(new Option(t.name, t.id));
  }
  drawCatalog();
}

function drawCatalog() {
  const query = $('#search').value.trim().toLowerCase();
  const filter = $('#filter').value;
  const matches = classes.filter(c => (!filter || c.track === filter) &&
    [trackName(c.track), c.id, c.title, c.project, ...c.topics].join(' ').toLowerCase().includes(query));
  const saved = pass.read().pass?.courses;
  $('#count').textContent = `${matches.length} of ${classes.length} classes`;
  $('#class-list').innerHTML = matches.map(c => `
    <article>
      <p class="eyebrow">${esc(trackName(c.track))} &nbsp; / &nbsp; ${esc(c.id)}</p>
      <h2>${esc(c.title)}</h2>
      <p><strong>Project</strong> · ${esc(c.project)}</p>
      <div class="class-actions">
        ${saved?.[c.id] ? `<a class="button" href="${campus}#study/${c.id}" aria-label="Resume ${esc(c.title)}">Resume</a>`
        : `<a class="button" href="#enroll/${c.id}" aria-label="Enroll in ${esc(c.title)}">Enroll</a>`}
        <a href="${campus}#course/${c.id}" aria-label="Details for ${esc(c.title)}">Details</a>
        <a href="${campus}#practice/${c.id}" aria-label="Practice test for ${esc(c.title)}">Practice test</a>
        ${c.track === 'cdl' ? '<a href="#cdl-map">Driving maps &amp; bridge safety</a>' : ''}
      </div>
    </article>`).join('') || '<p>No classes match. Try another search or clear the filters.</p>';
}

function updateClass() {
  const c = courseById(studyClass.value);
  $('#selection').textContent = c ? c.id + ' · ' + c.topics.length + ' study steps · Free practice test' : '';
  $('#study-form .result').textContent = '';
  const official = $('.course-select');
  if (official) official.value = COURSES.some(x => x.id === c?.id) ? c.id : '';
}

function listClasses(id = '') {
  studyClass.replaceChildren(new Option('Choose a class', ''));
  for (const t of tracks) {
    if (studyTrack.value && studyTrack.value !== t.id) continue;
    const group = document.createElement('optgroup');
    group.label = t.name;
    for (const c of classes.filter(x => x.track === t.id)) group.append(new Option(c.title + ' · ' + c.id, c.id));
    studyClass.append(group);
  }
  studyClass.value = id;
  updateClass();
}

function route(focus = false) {
  const [name, id] = location.hash.slice(1).split('/');
  const panel = name === 'catalog' ? 'catalog' : ['enroll','admissions','portal'].includes(name) ? 'enroll' : 'home';
  for (const tab of tabLinks) {
    const current = tab.hash === '#' + panel;
    tab.setAttribute('aria-selected', String(current));
    tab.tabIndex = current ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !current;
  }
  if (panel === 'catalog') {
    if (id && tracks.some(t => t.id === id)) {
      $('#filter').value = id;
      $('#search').value = '';
    }
    drawCatalog();
  }
  if (panel === 'enroll') {
    const c = courseById(id);
    studyTrack.value = c?.track || '';
    listClasses(c?.id);
    $('#remember').checked = pass.read().remember;
    $('#adult').checked = false;
    if (name === 'admissions' && $('#admissions')) $('#admissions').open = true;
  }
  const target = document.getElementById(name);
  if (target && target.matches('#how,#programs,#certificates,#tuition,#disclosures,#admissions,#portal,#membership-plans,#cdl-map')) {
    target.scrollIntoView();
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focus && !tabLinks.includes(document.activeElement)) document.getElementById(panel).focus({ preventScroll: true });
  }
}

function setup() {
  render();
  setupCDLLab();
  $('#search').addEventListener('input', drawCatalog);
  $('#filter').addEventListener('change', drawCatalog);
  $('#reset').addEventListener('click', () => {
    $('#filter').value = $('#search').value = '';
    drawCatalog();
    $('#search').focus();
  });
  studyTrack.addEventListener('change', () => listClasses());
  studyClass.addEventListener('change', updateClass);
  $('#study-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const id = studyClass.value;
      pass.enroll(id, $('#remember').checked);
      location.assign(campus + '#study/' + id);
    } catch (error) { $('#study-form .result').textContent = error.message; }
  });
  $('.tabs').addEventListener('keydown', event => {
    const index = tabLinks.indexOf(event.target);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1, ' ': index }[event.key];
    if (next === undefined || index < 0) return;
    event.preventDefault();
    const tab = tabLinks[(next + tabLinks.length) % tabLinks.length];
    tab.focus();
    tab.click();
  });
  window.addEventListener('hashchange', () => route(true));
  window.addEventListener('pageshow', e => { if (e.persisted) route(); });
  route();
  connect();
}

function formData(form) {
  const out = {};
  for (const el of form.elements) if (el.name && !el.matches(':disabled')) out[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  return out;
}

function wire(form, send) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const button = $('button', form);
    if (button.disabled) return;
    button.disabled = true;
    const out = $('.result', form);
    out.textContent = 'Sending\u2026';
    try { out.textContent = await send(formData(form)); } catch (e) { out.textContent = e.message; }
    finally { button.disabled = false; }
  });
}

function showRecord(r) {
  const el = $('#record');
  el.hidden = false;
  el.innerHTML = `<h3>${esc(r.student.name)} &middot; ${esc(r.student.number)}</h3>` + r.courses.map(c => `
    <article class="course">
      <h4>${esc(c.title)}<span class="status">${esc(c.status)}</span></h4>
      <progress max="${c.units}" value="${c.mastered}"></progress>
      <p>${c.mastered} of ${c.units} units mastered</p>
      <p>Tuition ${money(c.account.tuition)} &middot; Credits and payments ${money(c.account.credited)} &middot; <strong>Due ${money(c.account.due)}</strong></p>
      ${c.plan ? `<p>Payment plan: ${c.plan.items.map(i => `${money(i.cents)} by ${new Date(i.due_at * 1000).toLocaleDateString()}`).join(', ')}</p>` : ''}
      ${c.certificate ? `<p>Certificate ${esc(c.certificate.code)} (${esc(c.certificate.status)})</p>` : ''}
    </article>`).join('');
}

// The named application belongs only to the same-origin Azure registrar.
// The public form above never depends on its availability.
async function connect() {
  if (publicSite) return false;
  if ($('#apply-form')) return true;
  try {
    const result = await api('catalog');
    if (!Array.isArray(result.courses) || !result.courses.length) return false;
  } catch { return false; }
  $('#registrar').append($('#registrar-forms').content.cloneNode(true));
  const select = $('.course-select');
  select.add(new Option('Choose a registrar course', ''));
  for (const c of COURSES) select.add(new Option(c.title + ' · ' + c.id, c.id));
  updateClass();
  const age = $('#apply-form [name=ageBand]');
  const guardian = $('.guardian');
  function setGuardian() {
    const minor = !!age.value && age.value !== '18+';
    guardian.hidden = guardian.disabled = !minor;
    for (const input of guardian.elements) input.required = minor;
  }
  age.addEventListener('change', setGuardian);
  setGuardian();
  wire($('#apply-form'), async data => {
    const response = await api('apply', data);
    if (response.ok !== true || !response.id) throw Error('Application could not be confirmed. Please try again.');
    $('#apply-form').reset();
    setGuardian();
    // No application identifier, credentials or contact information in URLs.
    const destination = courseById(data.courseId) ? campus + '#course/' + data.courseId : '/practice?course=' + encodeURIComponent(data.courseId);
    try { sessionStorage.setItem('bu.application-received', data.courseId); } catch {}
    location.assign(destination);
    return 'Application received for review.';
  });
  wire($('#login-form'), async d => { await api('login', d); showRecord(await api('me')); return 'Signed in.'; });
  api('me').then(showRecord).catch(() => {});
  if (['#admissions','#portal'].includes(location.hash)) route();
  return true;
}


/* CDL self-study lab: existing KC tiles supply road geometry, never legal clearance.
 * No learner identity, location or progress is collected. The only geocode is a fixed
 * published reference corner (NOT an exact bridge point). Do not use for navigation.
 */
const CDL_CASES = {
  bridge: {name:'Independence Avenue near Wilson Avenue', query:'Independence Ave & Wilson Rd', pattern:/independence/i},
  i70: {name:'Downtown I-70 study area', center:[39.105,-94.579], pattern:/^(I[- ]?70|Interstate 70)(\b|$)/i},
  i35: {name:'Downtown I-35 study area', center:[39.098,-94.598], pattern:/^(I[- ]?35|Interstate 35)(\b|$)/i},
  urban: {name:'18th & Vine urban study area', center:[39.091232,-94.563359], pattern:/18th|Vine/i}
};
const CDL_GRID = { lat0:38.82, lon0:-94.784, dLat:.004, dLon:.005, rows:145, cols:88 };
const CDL_CLEARANCE = 144;
function cdlHeight(feet, inches) {
  if (feet==='' || inches==='') return null;
  const f=Number(feet), i=Number(inches);
  return Number.isInteger(f)&&Number.isInteger(i)&&f>=1&&f<=30&&i>=0&&i<=11 ? 12*f+i : null;
}
function cdlRisk(height, clearance=CDL_CLEARANCE) {
  if (height===null || !Number.isFinite(clearance) || clearance<=0) return 'unknown';
  return height>=clearance ? 'blocked' : 'verify';
}
function cdlTile(lat,lon) {
  return {c:Math.floor((lon-CDL_GRID.lon0)/CDL_GRID.dLon),r:Math.floor((lat-CDL_GRID.lat0)/CDL_GRID.dLat)};
}
function cdlTilePlans(lat,lon) {
  const {c,r}=cdlTile(lat,lon), plans=[];
  for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++) {
    const x=c+dc,y=r+dr;
    if(x>=0&&x<CDL_GRID.cols&&y>=0&&y<CDL_GRID.rows) plans.push({c:x,r:y});
  }
  return plans;
}
const CDL_QUESTIONS = [
  ['A training tractor-trailer is 13 ft 6 in tall. The reported Independence Avenue clearance is 12 ft. What do you do?', ['Proceed slowly','Stop safely before the restricted segment and obtain a verified legal alternative','Use the shoulder to pass'],1,'The vehicle is 18 inches taller than the reported clearance. Never attempt passage or rely on a shoulder.'],
  ['A road appears on the map but has no clearance record. What does that mean?', ['The road is approved for any truck','It has unlimited height','Clearance is unknown and must be verified'],2,'Street geometry is not a truck restriction database. A missing record is not a green light.'],
  ['A passenger-car map suggests a short detour. What should you check before accepting it?', ['Current truck-specific restrictions, signs, dimensions and weight','Only the distance','Whether the destination is nearby'],0,'A passenger route is not automatically legal or safe for a CMV. Check the complete truck route.'],
  ['You find that a current posted sign conflicts with an old map clearance. What is the safe response?', ['Trust the older map','Stop before committing and resolve the discrepancy with the road authority or dispatch','Compare the gap by eye'],1,'A map may be stale. Never use uncertainty or a visual estimate as permission to proceed.'],
  ['What does a bridge clearance reading tell you about allowed axle weight?', ['It proves the bridge supports the truck','It proves the bridge is open','Nothing by itself; weight restrictions require separate verification'],2,'Height and weight are independent constraints. Verify each and check current construction restrictions.']
];
function cdlQuizScore(answers) {
  return CDL_QUESTIONS.reduce((sum,q,i)=>sum+(answers[i]===q[2]?1:0),0);
}
function setupCDLLab() {
  const el=$('#cdl-map'); if(!el) return;
  const canvas=$('#cdl-canvas'), ctx=canvas.getContext('2d'), status=$('#cdl-map-status');
  const read=()=> {
    const h=cdlHeight($('#cdl-feet').value,$('#cdl-inches').value);
    const risk=cdlRisk(h), msg=$('#cdl-decision');
    msg.textContent=risk==='unknown'?'Enter a valid total height (whole feet and 0–11 inches). No passage decision can be made.':risk==='blocked'?
      'STOP — height meets or exceeds the reported 12 ft clearance. '+(h>144?'Vehicle exceeds the reported limit by '+(h-144)+' inches. ':'No safety margin. ')+'Obtain a verified legal alternative.':
      'Height is '+(144-h)+' inches below the historical reported figure. NOT clearance approval. Verify actual posted limits, official routing and all other restrictions.';
  };
  const emptyMap=()=>{ if(!ctx)return;ctx.fillStyle='#09182d';ctx.fillRect(0,0,canvas.width,canvas.height); };
  emptyMap();
  $('#cdl-feet').addEventListener('input',read);$('#cdl-inches').addEventListener('input',read);read();
  const chooser=$('#cdl-area'), loadButton=$('#cdl-map-load'); let job=0;
  chooser.addEventListener('change',()=>{job++;emptyMap();loadButton.disabled=false;status.textContent='Study area changed. Load its street map; no route is approved.';});
  async function getJSON(path,init={}) {
    const ctl=new AbortController(), timeout=setTimeout(()=>ctl.abort(),25000);
    try {const res=await fetch(path,{...init,signal:ctl.signal});if(!res.ok)throw Error('Map HTTP '+res.status);return await res.json();}
    finally {clearTimeout(timeout);}
  }
  loadButton.addEventListener('click',async()=>{
    const mine=++job, choice=CDL_CASES[chooser.value];loadButton.disabled=true;emptyMap();
    status.textContent='Loading '+choice.name+' from Blueback street geometry…';
    try {
      let center=choice.center;
      if(choice.query) {
        // TIGER geocoder searches fixed intersection only. Accept one unique result;
        // never guess the position or mislabel its coordinates as the bridge.
        const result=await getJSON('/api/kc/find',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:choice.query})});
        const points=(result.places||[]).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.kind==='corner');
        if(points.length!==1)throw Error('Reference intersection unavailable or ambiguous; bridge marker withheld.');
        center=[points[0].lat,points[0].lon];
      }
      if(mine!==job)return;
      const [lat,lon]=center, plans=cdlTilePlans(lat,lon); if(!plans.length)throw Error('Study area outside mapped grid.');
      const loaded=[];
      for(let i=0;i<plans.length;i+=3) {
        if(mine!==job)return;
        const batch=await Promise.allSettled(plans.slice(i,i+3).map(async({c,r})=>{
          const tile=await getJSON('/api/kc/tile/'+c+'/'+r);
          if(tile.c!==c||tile.r!==r||!Array.isArray(tile.s)||tile.missing?.includes('streets')||!tile.s.length)throw Error('Street data unavailable');
          return tile;
        }));
        loaded.push(...batch.filter(x=>x.status==='fulfilled').map(x=>x.value));
      }
      if(mine!==job)return;
      if(!loaded.length)throw Error('No street tiles were available.');
      if(!ctx)throw Error('Canvas unavailable; use the text case study and official map links.');
      const minC=Math.min(...plans.map(t=>t.c)),minR=Math.min(...plans.map(t=>t.r));
      const maxC=Math.max(...plans.map(t=>t.c))+1,maxR=Math.max(...plans.map(t=>t.r))+1;
      const w=CDL_GRID.lon0+minC*CDL_GRID.dLon,s=CDL_GRID.lat0+minR*CDL_GRID.dLat;
      const e=CDL_GRID.lon0+maxC*CDL_GRID.dLon,n=CDL_GRID.lat0+maxR*CDL_GRID.dLat;
      const at=(x,y)=>[(x-w)/(e-w)*canvas.width,(n-y)/(n-s)*canvas.height];
      emptyMap(); let matched=0,roadCount=0;
      // Draw base roads first and highlight actual matched centerlines second.
      for(const highlight of [false,true]) for(const t of loaded) for(const row of t.s) {
        if(!Array.isArray(row)||row.length!==3||!Array.isArray(row[2])||row[2].length<4||row[2].some(x=>!Number.isFinite(x)))continue;
        const [name,cls,pts]=row, match=choice.pattern.test(String(name||''));
        if(match!==highlight)continue;
        if(match)matched++;roadCount++;
        ctx.strokeStyle=match?'#f5b942':cls===1?'#7796b6':'#46627d';ctx.lineWidth=match?4:cls===1?2:1;
        ctx.beginPath();
        for(let i=0;i<pts.length-1;i+=2){const [x,y]=at(CDL_GRID.lon0+t.c*CDL_GRID.dLon+pts[i]/1e6,CDL_GRID.lat0+t.r*CDL_GRID.dLat+pts[i+1]/1e6);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.stroke();
      }
      if(choice.query) {
        const [x,y]=at(lon,lat);
        ctx.fillStyle='#fca5a5';ctx.strokeStyle='#ffd1d1';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(x,y,13,0,2*Math.PI);ctx.fill();ctx.stroke();
        ctx.fillStyle='#07142a';ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',x,y);
      }
      status.textContent=choice.name+' · '+loaded.length+' of '+plans.length+' street tiles loaded; '+roadCount+' drawn street segments; '+matched+' highlighted segments. '+(choice.query?'Warning marker is at the approximate reference intersection, not the surveyed bridge. ':'')+(loaded.length<plans.length?'Partial map: missing tiles. ':'')+(matched===0?'Selected corridor was not found in loaded geometry. ':'')+'No truck-legal route has been verified.';
    } catch(error) {if(mine===job){emptyMap();status.textContent='Map unavailable: '+error.message+' Read the text case study and official sources; no geometry invented.';}}
    finally{if(mine===job)loadButton.disabled=false;}
  });
  const quiz=$('#cdl-quiz');
  quiz.innerHTML=CDL_QUESTIONS.map((q,i)=>'<fieldset><legend>'+esc((i+1)+'. '+q[0])+'</legend>'+q[1].map((a,j)=>'<label><input type="radio" name="cdl-q'+i+'" value="'+j+'"> '+esc(a)+'</label>').join('')+'<p class="cdl-feedback" id="cdl-f'+i+'" role="status"></p></fieldset>').join('');
  $('#cdl-check').addEventListener('click',()=>{
    const answers=CDL_QUESTIONS.map((q,i)=>{const selected=quiz.querySelector('input[name="cdl-q'+i+'"]:checked');return selected?Number(selected.value):null;});
    const score=cdlQuizScore(answers);
    CDL_QUESTIONS.forEach((q,i)=>{$('#cdl-f'+i).textContent=(answers[i]===q[2]?'Correct. ':answers[i]===null?'Unanswered. ':'Review. ')+q[3];});
    $('#cdl-score').textContent=score+' of '+CDL_QUESTIONS.length+' correct. '+(score===CDL_QUESTIONS.length?'Practice mastery achieved. No official training credit.':'Review misses, then retry.');
  });
  $('#cdl-retry').addEventListener('click',()=>{quiz.querySelectorAll('input').forEach(input=>input.checked=false);quiz.querySelectorAll('.cdl-feedback').forEach(p=>p.textContent='');$('#cdl-score').textContent='Practice reset.';quiz.querySelector('input')?.focus();});
}

setup();
globalThis.institute = { TRACKS, COURSES, render, connect };
