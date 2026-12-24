// Local historical imagery only. All coordinates come from public atlas data.
(() => {
  'use strict';
  const data=window.NASA_MAP_DATA, $=id=>document.getElementById(id);
  const canvas=$('map'), ctx=canvas.getContext('2d'), select=$('area');
  let revision=0;
  const zoom=8, tileSize=256, scale=2**zoom;
  function project(lon,lat) {
    const phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
    return [(lon+180)/360*scale,(1-Math.asinh(Math.tan(phi))/Math.PI)/2*scale];
  }
  function image(asset) {
    return new Promise((resolve,reject)=>{
      const im=new Image(); im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(asset));
      im.src='tiles/'+asset;
    });
  }
  for (const [key,area] of Object.entries(data.areas)) {
    const option=document.createElement('option');option.value=key;option.textContent=area.label;select.append(option);
  }
  const requested=new URLSearchParams(location.search).get('area');
  select.value=Object.hasOwn(data.areas,requested)?requested:'ldn';
  async function draw() {
    const id=++revision, key=select.value, area=data.areas[key];
    const layer=document.querySelector('input[name=layer]:checked').value;
    const tiles=data.assets.filter(a=>a.areas.includes(key)&&a.asset.startsWith(layer+'-'));
    const xmin=Math.min(...tiles.map(t=>t.x)), xmax=Math.max(...tiles.map(t=>t.x));
    const ymin=Math.min(...tiles.map(t=>t.y)), ymax=Math.max(...tiles.map(t=>t.y));
    const width=(xmax-xmin+1)*tileSize,height=(ymax-ymin+1)*tileSize;
    const xy=(lon,lat)=>{const [x,y]=project(lon,lat);return [(x-xmin)*tileSize,(y-ymin)*tileSize]};
    $('status').textContent='Loading local tiles…'; $('name').textContent=area.label;
    $('source').textContent=tiles[0].source;
    $('coords').textContent='WGS84 reference extent: '+area.bounds.map(v=>v.toFixed(5)).join(', ')+' (west, south, east, north)';
    $('game').href=area.game;$('game').textContent='Open '+area.label;
    $('extra').replaceChildren();
    if(key==='kc'){const a=document.createElement('a');a.href='/truth-ave';a.textContent='Open Truth Ave';$('extra').append(a)}
    if(key==='stl'){const a=document.createElement('a');a.href='/stl-nights';a.textContent='Open St. Louis Nights';$('extra').append(a)}
    $('legend').textContent=key==='i70'?'Gold line: versioned MoDOT-based I-70 route. Surrounding imagery is regional context, not drivable area.':'Gold outline: atlas reference extent. It is not the playable boundary.';
    const results=await Promise.allSettled(tiles.map(t=>image(t.asset)));
    if(id!==revision)return;
    canvas.width=width;canvas.height=height;ctx.fillStyle='#080c10';ctx.fillRect(0,0,width,height);
    let loaded=0;
    results.forEach((r,i)=>{const t=tiles[i];if(r.status==='fulfilled'){ctx.drawImage(r.value,(t.x-xmin)*tileSize,(t.y-ymin)*tileSize);loaded++}});
    // Overlay only when source imagery is available. Never imply missing data was recovered.
    if(loaded===tiles.length){
      ctx.strokeStyle='#ffdb69';ctx.lineWidth=1.5;ctx.lineJoin='round';ctx.beginPath();
      if(key==='i70'){
        data.route.forEach(([lon,lat],i)=>{const [x,y]=xy(lon,lat);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
      }else{
        const [w,s,e,n]=area.bounds,[x,y]=xy(w,n),[x2,y2]=xy(e,s);
        ctx.strokeRect(x,y,x2-x,y2-y);
      }
    }
    const missing=width/tileSize*height/tileSize-tiles.length;
    const desc=area.label+' · '+tiles[0].source+'. '+loaded+' of '+tiles.length+' local tiles displayed.';
    canvas.setAttribute('aria-label',desc);
    $('caption').textContent=desc;
    $('status').textContent=loaded===tiles.length?'Local imagery ready.'+(missing?' '+missing+' outside-coverage cells omitted.':''):'Incomplete imagery: '+(tiles.length-loaded)+' tile(s) unavailable; reference overlay withheld.';
    canvas.dataset.ready=loaded===tiles.length?'yes':'partial';
  }
  const refresh=()=>{canvas.dataset.ready='loading';draw()};
  select.addEventListener('change',refresh);
  document.querySelectorAll('input[name=layer]').forEach(r=>r.addEventListener('change',refresh));
  refresh();
})();
