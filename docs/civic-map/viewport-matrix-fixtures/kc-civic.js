import { RESOURCES, CHECKED } from './kc-civic-data.js';
import { KC_TILE, markerAt, nasaPath, radarURL } from './nasa-regional.js';
import { fetchToday, todayCard } from './kc-today.js';
const el=(tag, label, cls)=>{const n=document.createElement(tag);if(label)n.textContent=label;if(cls)n.className=cls;return n;};
const button=(label,fn)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;};
const link=(name,url)=>{const a=el('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
export class CivicMap {
  constructor(host,{where,toggleTerrain}) {
    this.host=host;this.where=where;this.radarRequest=0;this.radarAt=0;
    const h=el('h2','Civic map & services');h.id='civic-title';
    const close=button('Close',()=>host.close());close.autofocus=true;const head=el('div','','civic-head');head.append(h,close);
    const controls=el('div','','civic-controls');
    const relief=button('NASA relief',()=>this.base('relief'));const night=button('NASA night lights',()=>this.base('night'));
    this.layerButtons={relief,night};
    const terrain=button('NASA texture on 3D ground',()=>{const on=toggleTerrain();terrain.setAttribute('aria-pressed',String(on));});
    terrain.setAttribute('aria-pressed','false');this.terrain=terrain;
    this.radarBtn=button('Weather radar overlay',()=>this.weather(!this.radarOn));this.radarBtn.setAttribute('aria-pressed','false');
    controls.append(relief,night,terrain,this.radarBtn);
    this.map=el('div','','civic-map');this.img=el('img');this.img.alt='Historical NASA regional satellite map';
    this.radar=el('img');this.radar.alt='NOAA/NWS radar base reflectivity';this.radar.hidden=true;this.radar.referrerPolicy='no-referrer';
    this.marker=el('canvas');this.marker.width=this.marker.height=256;this.marker.setAttribute('aria-hidden','true');
    this.map.append(this.img,this.radar,this.marker);
    this.mapStatus=el('p','');this.mapStatus.setAttribute('role','status');this.weatherStatus=el('p','');this.weatherStatus.setAttribute('role','status');
    this.report=el('div','','civic-report');this.report.hidden=true;
    // Required KCMO Open Data derivative-use notice, published at https://data.kcmo.org/terms.
    const sourceTerms=el('details');sourceTerms.append(el('summary','City open-data source terms'),
      el('p','This site provides applications using data that has been modified for use from its original source, www.data.kcmo.gov, the official open data website of the City of Kansas City. The City of Kansas City makes no claims as to the content, accuracy, timeliness, or completeness of any of the data provided at this site. The data provided at this site is subject to change at any time. It is understood that the data provided at this site is being used at one’s own risk.'),
      link('KCMO Open Data terms of use','https://data.kcmo.org/terms'));
    const heading=el('h3','Official public services');
    const filter=el('input');filter.type='search';filter.placeholder='Find a service, map or agency';filter.setAttribute('aria-label','Search public resources');
    this.results=el('div','','civic-links');filter.addEventListener('input',()=>this.list(filter.value));this.list('');
    host.append(head,controls,this.map,this.mapStatus,el('small','Regional historical imagery: NASA EOSDIS GIBS, MODIS and VIIRS teams. Not live, not street-level. Streets, addresses and terrain elevation use their own mapped sources.'),
      this.weatherStatus,this.report,sourceTerms,heading,el('p','Links open official public sites. Blueback does not file requests, apply for benefits or send your position. Check eligibility, hours and service conditions with each agency.'),
      filter,this.results,el('small','Latest source review '+CHECKED+'.'),link('Official NWS radar and warnings','https://radar.weather.gov/'));
    this.img.onerror=()=>{this.mapStatus.textContent='NASA regional imagery unavailable.';};
    host.addEventListener('close',()=>{this.weather(false);});
    this.base('relief');
  }
  base(layer){this.img.src=nasaPath(layer,KC_TILE);for(const [k,b] of Object.entries(this.layerButtons))b.setAttribute('aria-pressed',String(k===layer));}
  show(){if(this.host.open)return;this.host.showModal();this.locate();}
  locate(){const q=this.where(),p=markerAt(q.lat,q.lon),c=this.marker.getContext('2d');c.clearRect(0,0,256,256);
    if(p){c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.lineWidth=3;c.strokeStyle='#07111f';c.stroke();c.fillStyle='#ffdc62';c.fill();this.mapStatus.textContent='Simulated map position: '+q.lat.toFixed(5)+', '+q.lon.toFixed(5);}
    else this.mapStatus.textContent='Simulated position is outside this cached NASA region.';}
  list(query){const q=query.trim().toLowerCase();this.results.replaceChildren();
    // Normalize only exact Council District 3 query aliases; retain ordinary substring search.
    const districtQuery=/^(?:(?:council )?district 3|(?:third|3rd) (?:council )?district)$/.test(q.replace(/\s+/g,' '));
    const districtLabel=/\b(?:(?:council\s+)?district\s+3|(?:third|3rd)\s+(?:council\s+)?district)\b/i;
    for(const group of [...new Set(RESOURCES.map(r=>r.group))]){
    const rows=RESOURCES.filter(r=>r.group===group&&(districtQuery?(group==='City / regional'&&districtLabel.test(r.name+' '+r.description)):(r.group+' '+r.name+' '+r.description).toLowerCase().includes(q)));if(!rows.length)continue;
    const sec=el('section');sec.append(el('h4',group));const ul=el('ul');for(const r of rows){const li=el('li');li.append(link(r.name,r.url),el('span',r.description));ul.append(li);}sec.append(ul);this.results.append(sec);}
    if(!this.results.childElementCount)this.results.append(el('p','No matching resources.'));
  }
  async weather(on){this.radarOn=on;this.radarBtn.setAttribute('aria-pressed',String(on));const seq=++this.radarRequest;this.radar.hidden=true;this.report.hidden=!on;
    if(!on){this.radar.removeAttribute('src');this.weatherStatus.textContent='';return;}
    this.weatherStatus.textContent='Requesting NOAA/NWS regional radar…';this.report.textContent='Loading recent Kansas City weather report…';
    const report=fetchToday().then(d=>{if(this.radarOn&&seq===this.radarRequest)this.report.replaceChildren(todayCard(d,{showJob:false}));});
    // One image per explicit selection. No per-frame polling or personal-coordinate requests.
    let timeout;
    const done=(ok)=>{clearTimeout(timeout);if(seq!==this.radarRequest||!this.radarOn)return;this.radar.hidden=!ok;this.weatherStatus.textContent=ok?'NOAA/NWS base reflectivity retrieved '+new Date().toLocaleTimeString()+'. Image observation time not provided; for alerts use official radar.':'Radar unavailable. Consult the official NWS radar link; an empty or failed layer never means clear weather.';};
    this.radar.onload=()=>done(true);this.radar.onerror=()=>done(false);timeout=setTimeout(()=>done(false),10000);this.radar.src=radarURL()+'&_bb='+Date.now();await report;
  }
}
