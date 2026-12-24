// Offline, region-scale Natural Earth atlas. No tactical or live military locations.
export async function createAtlas(canvas,episodes){
 const ctx=canvas.getContext('2d'); let data=null,idx=0,zoom=false,ready=false;
 try{const r=await fetch(new URL('./regional-map.json',import.meta.url));if(!r.ok)throw Error('map');data=await r.json();ready=Array.isArray(data.layers.countries)}catch{}
 function draw(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#102e37';ctx.fillRect(0,0,w,h);
 if(!ready){ctx.fillStyle='#f6e7c9';ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillText('Regional map data unavailable. NASA Worldview remains available.',w/2,h/2);return;}
 const box=zoom?episodes[idx].bounds:data.bounds;const midLat=(box[1]+box[3])/2,cos=Math.cos(midLat*Math.PI/180),pad=22,scale=Math.min((w-pad*2)/((box[2]-box[0])*cos),(h-pad*2)/(box[3]-box[1]));
 const to=(p)=>[w/2+(p[0]-(box[0]+box[2])/2)*scale*cos,h/2-(p[1]-midLat)*scale];ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
 function ring(points){for(let i=0;i<points.length;i++){const [x,y]=to(points[i]);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}}
 function area(g){const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const p of polygons){ctx.beginPath();for(const r of p){ring(r);ctx.closePath()}ctx.fill('evenodd');ctx.stroke()}}
 for(const f of data.layers.countries){ctx.fillStyle='#7a7253';ctx.strokeStyle='#b5ae86';ctx.lineWidth=.7;area(f.geometry)}
 for(const f of data.layers.lakes){ctx.fillStyle='#214d58';ctx.strokeStyle='#7295a1';ctx.lineWidth=.5;area(f.geometry)}
 for(const f of data.layers.rivers){ctx.beginPath();const lines=f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;for(const l of lines)ring(l);ctx.strokeStyle='#75a3ac';ctx.lineWidth=1.15;ctx.stroke()}
 // Broad reference outlines and chapter markers, not battlefield markers.
 const b=episodes[idx].bounds;const [x1,y1]=to([b[0],b[3]]),[x2,y2]=to([b[2],b[1]]);ctx.strokeStyle='#f6c46c';ctx.lineWidth=1.5;ctx.setLineDash([5,4]);ctx.strokeRect(x1,y1,x2-x1,y2-y1);ctx.setLineDash([]);
 episodes.forEach((e,i)=>{const [x,y]=to(e.coord);if(x<10||x>w-10||y<10||y>h-10)return;ctx.beginPath();ctx.arc(x,y,i===idx?13:9,0,Math.PI*2);ctx.fillStyle=i===idx?'#f6c46c':'#1c383c';ctx.fill();ctx.strokeStyle='#f6c46c';ctx.lineWidth=1.5;ctx.stroke();ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=i===idx?'#1a2425':'#fff0d0';ctx.fillText(String(i+1),x,y)});ctx.restore();
 ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillStyle='#f4e9c2';ctx.font='12px system-ui';ctx.fillText(zoom?episodes[idx].region:'EASTERN MEDITERRANEAN • ARABIAN PENINSULA • IRANIAN PLATEAU',12,18);
 }
 return {ready,draw,select(i){idx=i;draw()},zoom(v){zoom=!!v;draw()}};
}
