// SVG command trace of exact Canvas draw. Not a browser screenshot.
// Usage: node <this> <staged-before-root> <staged-after-root> <output-dir>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
const [before,after,out]=process.argv.slice(2).map(x=>resolve(x));
mkdirSync(out,{recursive:true});
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
class Trace {
  constructor(){this.ops=[];this.svg=[];this.stack=[];this.style={fillStyle:'#000',strokeStyle:'#000',lineWidth:1,font:'10px sans-serif',textAlign:'left',transform:'',dash:[]};this.path=[];}
  get fillStyle(){return this.style.fillStyle} set fillStyle(v){this.style.fillStyle=v}
  get strokeStyle(){return this.style.strokeStyle} set strokeStyle(v){this.style.strokeStyle=v}
  get lineWidth(){return this.style.lineWidth} set lineWidth(v){this.style.lineWidth=v}
  get font(){return this.style.font} set font(v){this.style.font=v}
  get textAlign(){return this.style.textAlign} set textAlign(v){this.style.textAlign=v}
  save(){this.stack.push({...this.style});}
  restore(){this.style=this.stack.pop();}
  transform(){return this.style.transform? ' transform="'+this.style.transform+'"':'';}
  clearRect(...a){this.ops.push(['clearRect',...a]); this.svg.push('<rect x="0" y="0" width="720" height="440" fill="#0b0b0f"/>');}
  fillRect(x,y,w,h){this.ops.push(['fillRect',x,y,w,h]);this.svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${this.fillStyle}"${this.transform()}/>`);}
  strokeRect(x,y,w,h){this.ops.push(['strokeRect',x,y,w,h]);this.svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}"${this.transform()}/>`);}
  fillText(t,x,y){let fs=this.font.match(/(\d+)px/)?.[1]||10,anchor=this.textAlign==='right'?'end':'start';this.svg.push(`<text x="${x}" y="${y}" fill="${this.fillStyle}" text-anchor="${anchor}" font-family="sans-serif" font-size="${fs}" font-weight="${this.font.startsWith('bold')?'bold':'normal'}"${this.transform()}>${esc(t)}</text>`);}
  translate(x,y){this.ops.push(['translate',x,y]);this.style.transform+=` translate(${x} ${y})`;}
  rotate(a){this.ops.push(['rotate',a]);this.style.transform+=` rotate(${a*180/Math.PI})`;}
  setLineDash(d){this.style.dash=d;}
  beginPath(){this.path=[];}
  moveTo(x,y){this.path.push(`M${x},${y}`);}
  lineTo(x,y){this.path.push(`L${x},${y}`);}
  closePath(){this.path.push('Z');}
  fill(){this.svg.push(`<path d="${this.path.join(' ')}" fill="${this.fillStyle}"${this.transform()}/>`);}
  stroke(){this.svg.push(`<path d="${this.path.join(' ')}" fill="none" stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}"${this.style.dash.length?' stroke-dasharray="'+this.style.dash.join(' ')+'"':''}${this.transform()}/>`);}
  result(){return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="440" viewBox="0 0 720 440">'+this.svg.join('\n')+'</svg>\n';}
}
const folder='axiom0-casino/floor';
const {Checkride,drawCheckrideMap}= await import(pathToFileURL(join(after,folder,'chamber-flight.js')));
const {CHAMBER}=await import(pathToFileURL(join(after,folder,'chamber-brand.js')));
const gold=CHAMBER.colors.gold, cream=CHAMBER.colors.cream;
const src=readFileSync(join(before,folder,'chamber-sims.js'),'utf8');
const region=src.slice(src.indexOf("MOUNTS['chamber-flight']"),src.indexOf("MOUNTS['the-chair']"));
const draw=region.slice(region.indexOf('  const draw = () => {'),region.indexOf('  stopCurrent = loop'));
const ride=new Checkride('skylark'), state=ride.state();
const a=new Trace(), b=new Trace();
runInNewContext(draw+'\ndraw();',{ctx:a,ride,GOLD:gold,CREAM:cream,sel:{value:'skylark'},hud(){},report(){}});
drawCheckrideMap(b,state,{gold,cream});
for(const [name,tr] of [['before',a],['after',b]])writeFileSync(join(out,'trace-'+name+'.svg'),tr.result());
writeFileSync(join(out,'trace-metrics.json'),JSON.stringify({state,before:a.ops,after:b.ops},null,2)+'\n');
