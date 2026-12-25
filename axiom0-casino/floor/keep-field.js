/** Read-only field guide and canvas fallback. Never changes the deterministic Run. */
import { storyTarget } from './keep-story.js';
export function objective(r) {
  if (r.ready) return { kind: 'thing', x: r.L.climax + 20, y: 0, label: 'Face the thing' };
  const directed=storyTarget(r),room=r.L.rooms.find(q=>r.p.x>=q.x0&&r.p.x<q.x1);
  const work = [
    ...r.truths.filter(q => !q.got).map(q => ({...q, kind:'truth', label:'Document the truth'})),
    ...r.stains.filter(s => s.done < s.work).map(s => ({...s, kind:'stain', label:s.label}))
  ].sort((a,b) => Math.abs(a.x-r.p.x)+Math.abs(a.y-r.p.y)-Math.abs(b.x-r.p.x)-Math.abs(b.y-r.p.y));
  // Finish the present room before directing the player forward; don't skip the
  // actual cleanup work merely because the next story beat is several rooms away.
  if(directed&&!(directed.kind==='scene'&&Math.abs(directed.x-r.p.x)<50)){
    if(room&&directed.x>=room.x1){const local=work.find(q=>q.x>=room.x0&&q.x<room.x1);if(local)return local;}
    return directed;
  }
  return work[0]||null;
}
export function fieldState(r) {
  const target = objective(r), room = r.L.rooms.find(q => r.p.x < q.x1) || r.L.rooms.at(-1);
  const remaining = r.stains.filter(s => s.done < s.work).length;
  const threat = r.thing?.state || 'WAIT';
  let hint = 'Explore the house.';
  if (target) {
    const dx = target.x-r.p.x;
    hint = Math.abs(dx)<36 ? (target.kind==='scene'?'Look around the room':target.y-r.p.y>35 ? 'Jump up to the objective' : 'Hold WORK at the objective') :
      (dx>0?'→ ':'← ')+target.label+' · '+Math.max(1,Math.round(Math.abs(dx)/40))+' m';
  }
  if (['TELL','LUNGE'].includes(threat)) hint = 'HOLD STEADY — now';
  return {target, room, remaining, threat, hint};
}
export class FieldView {
  constructor(canvas) { this.canvas=canvas; this.ctx=canvas.getContext('2d'); if(!this.ctx) throw Error('Canvas unavailable'); this.fit(); }
  fit() { const c=this.canvas, box=c.getBoundingClientRect(), d=Math.min(2,globalThis.devicePixelRatio||1); this.w=Math.max(1,box.width); this.h=Math.max(1,box.height); c.width=Math.round(this.w*d); c.height=Math.round(this.h*d); this.ctx.setTransform(d,0,0,d,0,0); }
  open(r) { this.run=r; this.cx=r.p.x; }
  event() {}
  draw(r,dt) {
    if(this.run!==r) this.open(r);
    const g=this.ctx,w=this.w,h=this.h,L=r.L,p=r.p;
    const scale=Math.max(.65,Math.min(2,h/250,w/280)); this.cx+=(p.x-this.cx)*Math.min(1,Math.max(.05,dt*8));
    const X=x=>w*.5+(x-this.cx)*scale,Y=y=>h*.67-y*scale;
    const rect=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(x,y,a,b);};
    rect(0,0,w,h,'#070b0d');
    for(const room of L.rooms) {
      const x=X(room.x0), width=(room.x1-room.x0)*scale;
      if(x>w||x+width<0) continue;
      rect(x,Y(150),width,150*scale,room.climax?'#352321':'#282e2c');
      rect(x,Y(5),width,5*scale,'#625548');
      rect(x,Y(150),4*scale,150*scale,'#0c0e0e');
      g.fillStyle='#d2c5a8';g.font='12px system-ui';g.fillText(room.name,x+12,Y(132));
      for(let z=x+28;z<x+width;z+=50*scale) rect(z,Y(115),1,105*scale,'#353b38');
    }
    for(const [a,b] of L.floors) rect(X(a),Y(0),(b-a)*scale,13*scale,'#655145');
    for(const obj of L.plats) { const q=r.plat(obj); rect(X(q.x),Y(q.y),q.w*scale,8*scale,'#826b52'); }
    for(const z of L.hot) rect(X(z.x0),Y(0)-5,(z.x1-z.x0)*scale,5,'#e86e34');
    if(L.water&&r.water>-20) rect(0,Y(r.water),w,Math.max(0,h-Y(r.water)),'rgba(58,123,112,.36)');
    for(const s of r.stains) if(s.done<s.work) { rect(X(s.x)-13,Y(s.y)-8,26,8,'#65c0c5'); rect(X(s.x)-13,Y(s.y)-13,26*s.done/s.work,3,'#ebd7a5'); }
    for(const q of r.truths) if(!q.got) {g.fillStyle='#e8bd72';g.beginPath();g.arc(X(q.x),Y(q.y)-19,6,0,Math.PI*2);g.fill();}
    for(const f of r.foes) {g.fillStyle='#a34d49';g.beginPath();g.arc(X(f.x),Y(0)-7,6,0,Math.PI*2);g.fill();}
    for(const d of r.drops) if(d.t>=0&&d.y>-45) rect(X(d.x)-5,Y(d.y)-5,10,10,'#d28e54');
    if(r.thing) { const b=r.thing;rect(X(b.x)-12,Y(39),24,39*scale,['TELL','LUNGE'].includes(b.state)?'#ea6b57':'#792d30');}
    for(const q of r.presence?.at||[]) { const x=X(q.x), y=Y(q.y);g.fillStyle='#161b1b';g.beginPath();g.arc(x,y-49*scale,8*scale,0,Math.PI*2);g.fill();rect(x-9*scale,y-39*scale,18*scale,39*scale,'#121918');g.fillStyle='#b6b5a5';g.fillRect(x-4*scale,y-50*scale,2,1);g.fillRect(x+3*scale,y-50*scale,2,1);}
    rect(X(L.climax+40)-8,Y(22),16,22*scale,r.ready?'#ecc175':'#584f45');
    const px=X(p.x),py=Y(p.y);
    g.fillStyle='#dfd3b8';g.beginPath();g.arc(px,py-48*scale,7*scale,0,Math.PI*2);g.fill();
    rect(px-7*scale,py-39*scale,14*scale,25*scale,'#d4a85e');rect(px-7*scale,py-14*scale,5*scale,14*scale,'#b8b4a5');rect(px+2*scale,py-14*scale,5*scale,14*scale,'#b8b4a5');
    const shade=g.createRadialGradient(px,py-35*scale,20,px,py-35*scale,Math.max(w,h)*(.75+r.battery/200));shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.68)');rect(0,0,w,h,shade);
  }
}
