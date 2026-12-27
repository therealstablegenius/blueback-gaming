// No provider embeds or scraping. Public references are direct, user-activated links.
const panel=document.getElementById('kmkc-briefing'), output=document.getElementById('kmkc-metar-status');
const refresh=document.getElementById('kmkc-metar-refresh'), open=document.getElementById('kmkc-briefing-btn');
let timer=null,loading=false,last=null;
const visual=document.getElementById('kmkc-weather-visual');
function publish(observation){window.dispatchEvent(new CustomEvent('kmkc-metar-visual',{detail:visual.checked?observation:null}));}
visual.addEventListener('change',()=>render(last));
const format=(v,unit)=>typeof v==='number'&&Number.isFinite(v)?v+' '+unit:'Not reported';
function render(frame){
  const o=frame?.state==='AVAILABLE'&&frame.station==='KMKC'?frame.observation:null;
  if(!o||!Number.isFinite(o.observedAt)||Date.now()-o.observedAt>90*60000||o.observedAt>Date.now()+120000){
    publish(null);
    output.textContent=({NOT_CONFIGURED:'METAR synchronization is not configured.',STALE:'METAR expired; no current conditions shown.',UNAVAILABLE:'METAR unavailable.'})[frame?.state]||'METAR unavailable or expired.';
    return;
  }
  const rows=[
    ['Observed (UTC)',new Date(o.observedAt).toISOString().replace('T',' ').slice(0,16)+' UTC'],
    ['Wind',((o.windVariable?'Variable':format(o.windDirectionDeg,'°')))+' · '+format(o.windSpeedKt,'kt')+(o.windGustKt==null?'':' · gust '+format(o.windGustKt,'kt'))],
    ['Visibility',o.visibility?format(o.visibility.miles,'mi')+(o.visibility.atLeast?' or more':''):'Not reported'],
    ['Ceiling',format(o.ceilingFt,'ft AGL')],['Temperature',format(o.temperatureC,'°C')],
    ['Dew point',format(o.dewpointC,'°C')],['Altimeter',format(o.altimeterHpa,'hPa')],
    ['Clouds',Array.isArray(o.clouds)&&o.clouds.length?o.clouds.map(c=>c.cover+' '+format(c.baseFt,'ft AGL')).join(' · '):'Not reported'],
    ['Raw METAR',o.raw]
  ];
  const dl=document.createElement('dl');
  for(const [label,value] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}
  output.replaceChildren(dl);publish(o);
}
async function load(){
  if(loading)return;
  loading=true;refresh.disabled=true;output.textContent='Checking KMKC METAR…';
  try{
    const r=await fetch('/api/kmkc-weather',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('weather');
    last=await r.json();render(last);
  }catch{last=null;render({state:'UNAVAILABLE'});}
  finally{loading=false;refresh.disabled=false;}
}
open.addEventListener('click',()=>{if(!panel.open)panel.showModal();load();clearInterval(timer);timer=setInterval(()=>{if(panel.open&&!document.hidden)load();},300000);});
refresh.addEventListener('click',load);
panel.addEventListener('close',()=>{clearInterval(timer);timer=null;});
document.addEventListener('visibilitychange',()=>{if(panel.open&&!document.hidden&&last)render(last);});
