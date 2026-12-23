import * as THREE from '/casino-floor/three.module.js';
import {atlas,KC_CREDIT} from './atlas.js';

const homes=[
  {id:'row',name:'Lantern House',price:450,detail:'Garden bungalow  /  2 rooms',desc:'A brick hideaway with a reading nook and a porch facing the evening sun.',color:0xa05439},
  {id:'loft',name:'Copper Lofts',price:2000,detail:'Corner loft  /  2 floors',desc:'Two stories of tall windows, copper trim and a rooftop terrace above the avenue.',color:0x4b6070},
  {id:'villa',name:'The Overlook',price:3300,detail:'Hilltop villa  /  2 wings',desc:'Cream limestone, two glass bays and twin reflecting pools at the edge of town.',color:0xd3b795}
];
const slots=[
  {id:'lamp',name:'Lantern Square',price:250,detail:'Street billboard  /  01',desc:'Place a local game campaign above the storefronts.'},
  {id:'air',name:'Rotor Heights',price:500,detail:'Skyline billboard  /  02',desc:'Choose a campaign for the rooftop sign over the hangar district.'}
];
const offers=[...homes,...slots];
const artwork=[
  ['Blueback Radio','HOWARD ON AIR','#f9b060','#2e1829'],
  ['Night Owl Diner','OPEN ALL NIGHT','#86f1d7','#12393f'],
  ['Hangar Eight','THE SKY IS OURS','#e8d5ff','#34225a']
];
const key='sh9.estate.v1';
const fmt=n=>n.toLocaleString('en-US');
// Wins are the sole credit source. Replays and revisits never mint credit.
function account(){
  try{
    const wins=JSON.parse(localStorage.getItem('sh9.wins')||'[]');
    const owned=JSON.parse(localStorage.getItem(key)||'{}');
    if(!Array.isArray(wins)||typeof owned!=='object'||!owned||Array.isArray(owned))throw Error();
    const acts=new Set(wins.filter(n=>Number.isInteger(n)&&n>=1&&n<=9));
    let credits=acts.size*1000;
    const restored=localStorage.getItem('sh9.restored')==='yes';
    if(restored)credits-=500;
    for(const [id,index] of Object.entries(owned)){
      const item=offers.find(q=>q.id===id);
      if(!item||!Number.isInteger(index)||index<0||index>=artwork.length)throw Error();
      credits-=item.price;
    }
    if(credits<0)throw Error();
    return {owned,credits,count:acts.size,restored,open:acts.has(9)};
  }catch{return {error:true,open:false,owned:{},credits:0,count:0};}
}

export function availableCredits(){const saved=account();return saved.error?null:saved.credits;}

// Original miniature sets. The display homes and signs are deliberately kept
// in a separate scene from KC's real roads, addresses and building footprints.
function miniature(renderer,item,style,inside,owned){
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.08,150);
  const assets=new Set(), keep=o=>(assets.add(o),o);
  const unit=keep(new THREE.BoxGeometry()),panel=keep(new THREE.PlaneGeometry());
  const foliage=keep(new THREE.IcosahedronGeometry(1,1)),caches=new Map();
  const ad=slots.includes(item),loft=item.id==='loft',villa=item.id==='villa';
  const ink=0x172834,stone=0xe4d6b8,oak=0x815037,brass=0xd19756,slate=0x324052;
  const root=new THREE.Group();scene.add(root);
  const sky=new THREE.HemisphereLight(0xe7edff,0xd68a6c,1.75);
  const sun=new THREE.DirectionalLight(0xffd397,2.58);sun.position.set(-7,8,4);
  const rim=new THREE.DirectionalLight(0x8edcee,2.4);rim.position.set(5,2,-5);
  scene.add(sun,rim,sky);
  function material(color,unlit=false){
    if(color?.isMaterial)return color;
    const id=color+':'+unlit;
    if(!caches.has(id))caches.set(id,keep(unlit?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.74})));
    return caches.get(id);
  }
  function shape(g,c,x,y,z,w,h,d){
    const o=new THREE.Mesh(g,material(c));o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o;
  }
  const box=(x,y,z,w,h,d,c)=>shape(unit,c,x,y,z,w,h,d);
  const ball=(x,y,z,w,h,d,c)=>shape(foliage,c,x,y,z,w,h,d);
  function texture(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex=keep(new THREE.CanvasTexture(c));tex.colorSpace=THREE.SRGBColorSpace;
    return keep(new THREE.MeshBasicMaterial({map:tex}));
  }
  const backdrop=texture(16,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    ['#0b1825','#284659','#916057','#2f3846','#101e2a'].forEach((col,i)=>g.addColorStop(i*.25,col));
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  scene.background=backdrop.map;
  const lit=material(0xffda8b,true),cool=material(0x80d5cb,true);
  const shadow=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#040c17b0');g.addColorStop(1,'#070c1400');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  shadow.transparent=true;shadow.depthWrite=false;
  function shade(x,z,w,d,y=.022){shape(panel,shadow,x,y,z,w,d,1).rotation.x=-Math.PI*.5;}
  function tree(x,z,h){
    shade(x,z,2.2,1.8);
    box(x,h*.27,z,.101,h*.54,.1,oak);
    ball(x,h*.66,z,h*.22,h*.42,h*.21,0x2c594d);
    ball(x-.22,h*.86,z,h*.16,h*.3,h*.15,0x547661);
  }
  function window(x,y,z,w,h){
    box(x,y,z,w+.11,h+.11,.085,ink);
    box(x,y,z+.052,w,h,.026,lit);
    box(x,y,z+.075,.055,h,.05,ink);box(x,y+h*.2,z+.075,w,.06,.055,ink);
    box(x,y-h*.5-.05,z+.06,w+.25,.12,.26,stone);
  }
  function sign(x,y,z,w,h,copy){
    const [name,tag,fg,bg]=copy;
    const art=texture(1024,384,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(16,16,W-32,H-32);
      c.fillStyle=fg;c.textAlign='center';c.font='bold 106px Georgia,serif';c.fillText(name,W/2,196,944);
      c.fillRect(410,246,204,4);c.font='bold 44px Arial,sans-serif';c.fillText(tag,W/2,322,910);
    });
    box(x,y,z,w+.13,h+.14,.21,ink);shape(panel,art,x,y,z+.116,w,h,1);
  }
  // A shallow bevel and brass perimeter give each set a lit display plinth.
  box(0,-.51,0,13.5,.45,9.5,ink);box(0,-.295,0,13.52,.052,9.52,brass);
  box(0,-.14,0,13.56,.28,9.56,inside?oak:ad?slate:0x395246);
  shade(0,0,24,15,-.78);
  if(inside){
    const wall=loft?0x774331:villa?0xd4b495:0x3c5755;
    box(0,2.28,-4.45,13.48,4.56,.25,wall);
    box(-6.64,2.28,0,.22,4.56,9.1,wall);
    for(let i=0;i<12;i++)box(0,.01,i*.76-4.04,13.46,.05,.735,i%2?0x97664c:0xa47051);
    box(0,.11,0,7,.08,5.4,0x182c3c);
    box(0,.154,0,6.77,.02,5.15,0xdab584);
    box(0,.17,0,6.61,.018,4.99,loft?0x724434:0x315053);
    for(const x of [-4.3,4.3])window(x,2.58,-4.25,2.79,2.74);
    sign(0,2.89,-4.21,4.24,1.56,[item.name,'RESIDENT  /  09','#f4c183','#17252f']);
    box(0,.55,-2.18,5.22,.72,1.62,item.color);box(0,1.1,-2.83,5.22,1.34,.34,item.color);
    for(const x of [-2.54,2.54])box(x,.83,-2.12,.39,1.06,1.65,stone);
    for(const x of [-1.53,0,1.53]){
      box(x,.94,-1.98,1.49,.29,1.14,stone);
      box(x,1.32,-2.42,1.49,.87,.31,stone).rotation.x=-.22;
    }
    for(const x of [-1.73,1.73])box(x,1.41,-2.03,.67,.61,.22,loft?0xa45a37:0x457173).rotation.z=.21*x;
    shade(0,.55,5.55,3.17,.199);shade(0,-1.93,7.95,3.01,.2);
    for(const x of [-1.27,1.27])box(x,.45,.45,.15,.63,1.37,brass);
    box(0,.82,.45,3.43,.16,1.56,oak);
    box(-.66,.963,.52,.71,.11,.58,stone);box(-.66,1.03,.52,.67,.047,.56,slate);
    box(.77,1.1,.5,.31,.43,.31,brass);
    for(let i=-1;i<=1;i++)ball(.77+i*.15,1.54,.5,.14,.31,.13,0x44684b);
    for(const x of [-4.7,4.7]){
      box(x,1.2,-1,.075,2.34,.075,brass);
      shade(x,-1,1.85,1.85,.068);
      box(x,2.32,-1,.76,.81,.76,lit);box(x,.13,-1,.61,.18,.61,ink);
    }
    box(-5.9,1.25,.76,.9,2.45,3.85,ink);
    for(let j=0;j<3;j++)for(let i=0;i<10;i++){
      box(-5.57,.49+j*.78,-.85+i*.36,.5,.56,.3,[oak,brass,stone,0x564643][(j+i)%4]);
    }
  }else if(ad){
    const roof=item.id==='air';
    box(0,.07,1.95,13.46,.14,3.85,0x232f3a);
    for(let i=-3;i<=3;i++)box(i*1.91,.154,2,.87,.022,.064,0xe3c28e);
    for(let i=-3;i<=3;i++){
      const h=[2.9,4.19,1.52,2.8,1.8,3.36,2.8][i+3]+(roof?.66:0);
      box(i*1.86,h/2,-3.26,1.78,h,2.1,i%2?slate:ink);
      for(let j=0;j<h-.55;j+=.62)for(const side of [-1,1])
        box(i*1.86+side*.34,j+.47,-2.197,.39,.24,.04,(i+j*2)%3<1?cool:lit);
    }
    for(const x of [-2.69,2.69]){
      box(x,2.28,-.5,.23,4.52,.26,ink);box(x,.33,-.5,.71,.66,.78,stone);
    }
    sign(0,4.12,-.42,8.4,3.15,artwork[style]);
    for(const x of [-3.4,0,3.4]){box(x,5.96,-.1,.16,.16,.9,ink);box(x,5.88,.33,.59,.15,.34,lit);}
    for(const x of [-5.53,5.53]){box(x,1.55,3.99,.1,3.1,.1,ink);box(x,3.15,3.99,.39,.33,.39,lit);}
  }else{
    box(0,.037,3.05,1.76,.09,3.29,0xd1b99f);
    for(const side of [-1,1]){
      tree(side*5.72,-2.48,side>0?3.99:4.7);
      tree(side*6.07,1.34,2.48);
      for(let i=0;i<5;i++)ball(side*(1.41+i*.71),.32,2.31,.42,.37,.37,0x507c52);
      for(let i=0;i<3;i++){
        box(side*1.18,.32,2.92+.68*i,.102,.6,.102,ink);
        box(side*1.18,.64,2.92+.68*i,.16,.12,.16,lit);
      }
    }
    shade(0,-.55,13,8.8);
    const high=loft?5.14:villa?3.58:2.86,w=villa?10:8;
    box(0,.21,-.66,w+.3,.46,5,stone);
    box(0,high/2+.3,-.67,w,high,4.82,item.color);
    box(0,high+.34,-.66,w+.5,.18,5.26,ink);
    if(!loft&&!villa){
      const angle=Math.atan(1.56/2.65);
      for(const side of [-1,1])box(0,3.83,-.66+side*1.38,8.64,.23,3.33,slate).rotation.x=side*angle;
      for(let n=0;n<11;n++)box(0,3.17+n*.126,-.66,7.98,.14,4.8-n*.44,item.color);
      for(let i=-9;i<=9;i++){
        for(const side of [-1,1])box(i*.45,3.926,-.66+side*1.38,.034,.044,3.34,ink).rotation.x=side*angle;
      }
      box(2.85,4.06,-1.8,.62,1.85,.74,0x814638);
      box(2.85,5,-1.8,.79,.13,.9,ink);
    }else{
      box(0,high+.51,-.66,w+.29,.17,5,brass);
      box(0,high+.65,-.66,w,.12,4.86,slate);
      if(loft){
        box(0,2.96,1.96,8.2,.15,.89,ink);
        for(const x of [-2.81,-.94,.94,2.81])window(x,4.13,1.78,1.47,1.86);
        for(let n=-5;n<=5;n++)box(n*.73,5.87,1.6,.054,.7,.053,brass);
        box(0,6.25,1.6,7.4,.068,.066,brass);
      }else{
        for(const k of [-1,1]){
          box(k*3.5,1.83,1.38,3.14,3.63,1.41,stone);
          box(k*3.5,3.77,1.42,3.44,.25,1.84,ink);
          box(k*3.89,.12,3.64,3.9,.18,1.57,0x50b9c2);
        }
      }
    }
    for(const side of [-1,1]){
      window(side*(villa?3.46:2.48),1.71,villa?2.12:1.78,villa?2.54:2.02,villa?2.41:1.58);
      box(side*.89,1.41,2.06,.12,2.8,.12,brass);
      box(side*.84,1.93,1.96,.19,.33,.21,lit);
      for(const z of [-1.9,.21]){
        box(side*(w/2+.024),1.79,z,.05,1.6,1.19,lit);
        box(side*(w/2+.052),1.79,z,.064,1.63,.065,ink);
        if(loft)box(side*(w/2+.024),4.15,z,.05,1.55,1.19,lit);
      }
    }
    box(0,1.35,1.84,1.22,2.26,.22,ink);
    box(0,1.42,1.98,.87,1.84,.09,owned?0x26746d:oak);
    box(.29,1.4,2.05,.07,.46,.06,brass);box(0,2.68,2.05,2.35,.16,.98,ink);
    for(let i=0;i<3;i++)box(0,.14+i*.11,2.56-i*.24,1.85,.14,.31,stone);
    if(owned){
      box(-3,.49,3.7,.09,.98,.09,ink);
      sign(-3,1.09,3.7,2.17,.78,['Welcome home','RESIDENT  /  09','#fff2ca','#215051']);
    }
  }
  const batches=new Map();
  for(const part of [...root.children]){
    if(part.geometry!==unit)continue;
    if(!batches.has(part.material))batches.set(part.material,[]);
    batches.get(part.material).push(part);
  }
  for(const [mat,parts] of batches){
    if(parts.length<3)continue;
    const instanced=keep(new THREE.InstancedMesh(unit,mat,parts.length));
    parts.forEach((part,i)=>{part.updateMatrix();instanced.setMatrixAt(i,part.matrix);root.remove(part);});
    root.add(instanced);
  }
  return {
    draw(aspect,angle,range){
      const r=range*Math.max(.93,1.08/aspect);
      const tilt=inside?.51:ad?.18:.365;
      const aim=inside?1.34:ad?2.71:loft?2.3:1.78;
      cam.aspect=aspect;cam.updateProjectionMatrix();
      cam.position.set(r*Math.cos(tilt)*Math.sin(angle),aim+r*Math.sin(tilt),r*Math.cos(tilt)*Math.cos(angle));
      cam.lookAt(0,aim,0);renderer.render(scene,cam);
    },
    dispose(){root.clear();scene.clear();for(const a of assets)a.dispose();assets.clear();}
  };
}

export function openEstate({renderer,route,exit}){
  const office=document.createElement('div');
  office.id='office';office.setAttribute('role','region');office.setAttribute('aria-label','Howard Rice Real Estate');
  office.innerHTML=`
    <div class="re-head">
      <div class="re-business"><span aria-hidden="true" class="re-monogram">HR</span><div>Howard Rice<small>Real Estate</small></div></div>
      <div class="re-credit"><strong></strong><small>Game credits</small></div>
      <button type="button" data-do="exit">Back to game</button>
    </div>
    <div class="re-stage">
      <div class="re-view" role="img" tabindex="0" aria-label="Virtual property. Drag or use the arrow keys to rotate."></div>
      <span class="re-caption"></span>
      <div class="re-orbit" role="group" aria-label="3D view controls">
        <button type="button" data-do="left" aria-label="Rotate left">↶</button>
        <button type="button" data-do="right" aria-label="Rotate right">↷</button>
        <button type="button" data-do="in" aria-label="Zoom in">+</button>
        <button type="button" data-do="out" aria-label="Zoom out">−</button>
        <button type="button" data-do="reset">Reset view</button>
      </div>
    </div>
    <div class="re-side">
      <div class="re-menu" role="group" aria-label="Office services">
        <button data-do="homes">Homes</button><button data-do="ads">Ad space</button><button data-do="map">Explore KC</button>
      </div>
      <div class="re-copy"></div>
      <div class="re-alert" role="status" aria-live="polite"></div>
      <div class="re-terms">Fictional homes and ads only. No cash value or real property rights. Saved in this browser.</div>
    </div>`;
  document.body.append(office);
  const el=s=>office.querySelector(s),copy=el('.re-copy'),alert=el('.re-alert'),viewer=el('.re-view');
  const controller=new AbortController(),on=(node,type,fn,opts={})=>node.addEventListener(type,fn,{signal:controller.signal,...opts});
  const previousFocus=document.activeElement;
  let state=account(),tab='homes',selected=homes[0],inside=false,confirming=false,working=false,disposed=false;
  let view=null,art=0,range=22,angle=.41,drag=null,priorMapInfo='';
  const hub=route.point(9),start=route.point(1);
  const places=[['95th Street',hub.lat,hub.lon],['Independence Ave',start.lat,start.lon],['18th & Vine',39.091232,-94.563359],['Crossroads',39.0912,-94.5815]];
  let place=0,lat=hub.lat,lon=hub.lon;
  const has=()=>Object.hasOwn(state.owned,selected.id);
  const ownedItem=q=>Object.hasOwn(state.owned,q.id);
  function message(text){alert.textContent=text;}
  function focus(action){el('[data-do="'+action+'"]')?.focus({preventScroll:false});}
  function reset(){
    range=tab==='map'?425:inside?20:24;
    angle=tab==='map'?.51:inside?.24:tab==='ads'?-.21:.43;
  }
  function showView(){
    view?.dispose();view=null;reset();
    el('.re-stage').hidden=!state.open;office.classList.toggle('re-locked',!state.open);
    if(!state.open)return;
    const label=tab==='map'?'KC surface map':inside?'Your living room':tab==='ads'?(has()&&art===state.owned[selected.id]?'Reserved sign':'Artwork preview'):has()?'Your home':'Virtual tour';
    el('.re-caption').textContent=label;
    viewer.setAttribute('aria-label',label+'. '+(tab==='map'?'':selected.name+'. ')+'Drag or use the arrow keys to rotate.');
    if(tab==='map'){
      priorMapInfo='';
      // Atlas labels size against the office viewport, not the full game canvas.
      const surface={domElement:viewer,render:(scene,camera)=>renderer.render(scene,camera)};
      view=atlas(surface,{lat,lon,elevation:route.height(lat,lon)},route.height);
    }else view=miniature(renderer,selected,art,inside,has());
  }
  function render(){
    el('.re-credit strong').textContent=state.error?'—':fmt(state.credits);
    el('.re-menu').hidden=!state.open;
    el('.re-terms').hidden=!state.open;
    if(!state.open){
      copy.innerHTML=state.error?'<h2>Storage unavailable</h2><p>Enable site storage or restore your game save to open the office. Your saved data has not been changed.</p>':'<h2>Office locked</h2><p>Complete Act IX to open Howard’s office and explore Kansas City.</p>';
      return;
    }
    for(const b of el('.re-menu').children)b.setAttribute('aria-pressed',String(b.dataset.do===tab));
    if(tab==='map'){
      copy.innerHTML=`<div class="re-kicker">Free exploration</div><h2>Kansas City</h2>
        <p>Tour the city in 3D. The homes in Howard’s office are separate fictional sets.</p>
        <label for="re-place">Jump to a district</label>
        <select id="re-place">${places.map(([name],i)=>'<option value="'+i+'" '+(place===i?'selected':'')+'>'+name+'</option>').join('')}${place<0?'<option value="-1" selected>Custom location</option>':''}</select>
        <div class="re-compass" role="group" aria-label="Move the map by 150 metres">
          <button data-do="west">West</button><button data-do="north">North</button><button data-do="south">South</button><button data-do="east">East</button>
        </div>
        <p class="re-stats">${lat.toFixed(5)}°, ${lon.toFixed(5)}°<br><span id="re-geo">Loading city…</span></p>
        <a class="re-main" target="_blank" rel="noopener" aria-label="Walk, drive or fly in KC (opens in a new tab)" href="/kc-3d?at=${lat.toFixed(6)},${lon.toFixed(6)}">Walk, drive or fly in KC</a>
        <div class="re-source"></div>`;
      el('.re-source').textContent=KC_CREDIT;
      return;
    }
    const ad=tab==='ads',list=ad?slots:homes,paid=has(),q=selected;
    const cost=paid?0:q.price,afford=state.credits>=cost;
    const action=paid?(ad?'Update artwork':inside?'Return outside':'Visit home'):ad?'Reserve sign':'Buy home';
    copy.innerHTML=`<div class="re-kicker">${ad?'Virtual advertising':'Virtual collection'} &nbsp; / &nbsp; ${list.filter(ownedItem).length} of ${list.length}</div>
      <div class="re-list">${list.map(it=>'<button data-do="'+it.id+'" aria-pressed="'+(q===it)+'"><span>'+it.name+'</span><b>'+(ownedItem(it)?(ad?'Reserved':'Owned'):fmt(it.price)+' CR')+'</b></button>').join('')}</div>
      <div class="re-kicker">${q.detail}</div><h2>${q.name}</h2>
      <p>${inside?'Welcome home. Drag to look around the furnished living room.':q.desc}</p>
      ${ad?'<label for="re-art">Campaign artwork</label><select id="re-art">'+artwork.map(([name],i)=>'<option value="'+i+'" '+(i===art?'selected':'')+'>'+name+'</option>').join('')+'</select>':''}
      ${confirming?'<div class="re-check">Spend '+fmt(cost)+' credits on '+q.name+'? You’ll have '+fmt(state.credits-cost)+' left. This choice is permanent on this save.</div><div class="re-confirm"><button data-do="cancel">Cancel</button><button class="re-main" data-do="confirm">Confirm '+fmt(cost)+' CR</button></div>':
        '<button class="re-main" data-do="action" '+(!afford||ad&&paid&&art===state.owned[q.id]?'disabled':'')+'>'+(paid&&ad&&art===state.owned[q.id]?'On display':action)+(cost?' · '+fmt(cost)+' CR':'')+'</button>'}
      <div class="re-earn">${!afford?'Need '+fmt(cost-state.credits)+' more credits. ':''}${paid&&ad?'Your artwork is visible in this game on this browser. Change it for free.':fmt(state.count*1000)+' earned · '+fmt(state.count*1000-state.credits)+' spent'+(state.restored?' including 500 for soul restoration':'')+'. Earn 1,000 credits the first time you win each act.'}</div>`;
  }
  function refresh(toFocus){
    message('');render();showView();if(toFocus)focus(toFocus);
  }
  function select(item){
    selected=item;art=state.owned[item.id]??0;inside=false;confirming=false;
  }
  function transaction(){
    if(working||disposed||!state.open)return;
    const id=selected.id,previous=state.owned[id],wanted=art;
    working=true;
    const commit=()=>{
      if(disposed||selected.id!==id)return;
      const fresh=account();
      if(!fresh.open||fresh.owned[id]!==previous){
        state=fresh;select(selected);refresh();
        message('The save changed. Review your current balance before trying again.');return;
      }
      const fee=previous===undefined?selected.price:0;
      if(fee>fresh.credits||(!fee&&tab!=='ads')){state=fresh;confirming=false;refresh();message('Check your balance. No credits were spent.');return;}
      const serialized=JSON.stringify({...fresh.owned,[id]:wanted});
      localStorage.setItem(key,serialized);
      state=account();
      if(!state.open||state.owned[id]!==wanted)throw Error();
      confirming=false;refresh();
      message((tab==='homes'?'Your home is ready to visit.':'Your sign is on display.')+' Balance '+fmt(state.credits)+' credits.');
      if(tab==='homes')focus('action');else el('#re-art')?.focus();
    };
    const run=async()=>{
      try{
        if(navigator.locks?.request)await navigator.locks.request(key,commit);
        else commit();
      }catch{
        if(!disposed){
          state=account();confirming=false;refresh();
          message('Could not verify the save. Check site storage and your balance before trying again.');
        }
      }finally{working=false;}
    };
    run();
  }
  const zoom=delta=>{range=tab==='map'?Math.min(900,Math.max(150,range*delta)):Math.min(37,Math.max(13,range*delta));};
  function rotate(delta){
    angle+=delta;
    if(inside||tab==='ads')angle=Math.max(-1,Math.min(1,angle));
  }
  function handle(action){
    if(action==='exit'){exit();return;}
    if(working||!state.open)return;
    if(action==='left')return rotate(-.36);
    if(action==='right')return rotate(.36);
    if(action==='in')return zoom(.8);
    if(action==='out')return zoom(1.25);
    if(action==='reset')return reset();
    if(action==='homes'||action==='ads'||action==='map'){
      tab=action;select(tab==='ads'?slots[0]:homes[0]);refresh();return;
    }
    if(tab==='map'){
      const x=(action==='east')-(action==='west'),y=(action==='north')-(action==='south');
      if(!x&&!y)return;
      const a=lat+y*150/111020,b=lon+x*150/(111320*Math.cos(lat*Math.PI/180));
      if(!Number.isFinite(route.height(a,b)))return message('Edge of the terrain survey. Open KC in 3D to travel farther.');
      const prevAngle=angle,prevRange=range;
      lat=a;lon=b;place=-1;refresh(action);range=prevRange;angle=prevAngle;return;
    }
    const item=offers.find(q=>q.id===action);
    if(item){select(item);refresh(action);return;}
    if(action==='cancel'){confirming=false;render();focus('action');return;}
    if(action==='confirm'&&confirming)return transaction();
    if(action!=='action')return;
    if(has()){
      if(tab==='ads'){transaction();return;}
      inside=!inside;refresh('action');return;
    }
    if(state.credits>=selected.price){confirming=true;render();focus('cancel');}
  }
  on(office,'click',e=>{const action=e.target.closest('[data-do]')?.dataset.do;if(action)handle(action);});
  on(office,'change',e=>{
    if(working||!state.open)return;
    if(e.target.id==='re-art'){art=Number(e.target.value);confirming=false;refresh();el('#re-art').focus();}
    if(e.target.id==='re-place'&&Number(e.target.value)>=0){
      place=Number(e.target.value);[,lat,lon]=places[place];refresh();el('#re-place').focus();
    }
  });
  on(office,'keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();handle(confirming?'cancel':'exit');return;}
    if(e.target!==viewer)return;
    const action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'in',ArrowDown:'out','+':'in','-':'out'}[e.key];
    if(action){e.preventDefault();handle(action);}
  });
  on(viewer,'pointerdown',e=>{
    drag={id:e.pointerId,x:e.clientX};viewer.setPointerCapture(e.pointerId);
  });
  on(viewer,'pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    rotate((drag.x-e.clientX)*.009);drag.x=e.clientX;
  });
  on(viewer,'lostpointercapture',()=>{drag=null;});
  on(viewer,'wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.09:.91);},{passive:false});
  on(window,'storage',e=>{
    if(e.key===null||[key,'sh9.wins','sh9.restored'].includes(e.key)){
      state=account();select(selected);refresh();message('Your save was updated in another tab.');
    }
  });
  const viewport=new THREE.Vector4(),clip=new THREE.Vector4(),size=new THREE.Vector2();
  function draw(aspect){
    if(disposed||!view)return;
    const rect=viewer.getBoundingClientRect(),canvas=renderer.domElement.getBoundingClientRect();
    if(!rect.width||!rect.height||!canvas.width||!canvas.height)return;
    renderer.getSize(size);renderer.getViewport(viewport);renderer.getScissor(clip);
    const test=renderer.getScissorTest(),sx=size.x/canvas.width,sy=size.y/canvas.height;
    const x=(rect.x-canvas.x)*sx,y=(canvas.bottom-rect.bottom)*sy,w=rect.width*sx,h=rect.height*sy;
    renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);renderer.setScissorTest(true);
    try{
      view.draw(rect.width/rect.height||aspect,angle,range);
      if(tab==='map'){
        const detail=view.info();if(priorMapInfo!==detail){priorMapInfo=detail;el('#re-geo').textContent=detail;}
      }
    }finally{renderer.setViewport(viewport);renderer.setScissor(clip);renderer.setScissorTest(test);}
  }
  function dispose(){
    if(disposed)return;
    disposed=true;controller.abort();view?.dispose();office.remove();
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  refresh();focus('exit');return {draw,dispose};
}
