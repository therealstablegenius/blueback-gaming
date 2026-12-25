// Read-only exact renderer fragment and CSS check. Does not run a browser or game.
import { readFileSync } from 'node:fs';
export function inspectDominoes(source,css) {
  const start=source.indexOf('  function tileEl('), end=source.indexOf('  function say(',start);
  const map=source.match(/  const PIPS = \{[^\n]+\};/);
  const boardStart=source.indexOf('  function halfEl('),boardEnd=source.indexOf('  function boardTileEl(',boardStart);
  if(start<0||end<=start||!map||boardStart<0||boardEnd<=boardStart)throw Error('Source boundaries changed');
  const node=tag=>({tag,children:[],style:{},attrs:{},events:{},textContent:'',className:'',
    setAttribute(k,v){this.attrs[k]=v},appendChild(n){this.children.push(n);return n},addEventListener(k,f){this.events[k]=f}});
  const doc={createElement:node};
  const build=new Function('document',map[0]+'\n'+source.slice(start,end)+'\n'+source.slice(boardStart,boardEnd)+'\nreturn {tileEl,halfEl};')(doc);
  // Independent row-major expected positions: top-left = 1 / 1.
  const expected=[
    [],['2 / 2'],['1 / 1','3 / 3'],['1 / 1','2 / 2','3 / 3'],
    ['1 / 1','1 / 3','3 / 1','3 / 3'],['1 / 1','1 / 3','2 / 2','3 / 1','3 / 3'],
    ['1 / 1','1 / 3','2 / 1','2 / 3','3 / 1','3 / 3']
  ];
  const metrics={oriented:0,counts:0,canonical:0,zeros:0,zeroBlank:0,labels:0,clicks:0,noBoardClick:0,halfHidden:0,allFivesBoard:0,css3x3:false};
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(let a=0;a<=6;a++)for(let b=0;b<=6;b++){
    metrics.oriented++;
    let calls=0;const tile=build.tileEl([a,b],'in-hand selected',()=>calls++);
    const halves=tile.children.filter(x=>x.className==='dom-half');
    if(halves.length!==2||tile.children.length!==3||tile.children[1].className!=='dom-div')throw Error('structure mismatch');
    if(halves[0].children.length===a&&halves[1].children.length===b)metrics.counts++;
    if(halves.every((h,i)=>eq(h.children.map(x=>x.style.gridArea),expected[[a,b][i]])&&!h.textContent))metrics.canonical++;
    if(a===0||b===0){metrics.zeros++;if(halves.every((h,i)=>[a,b][i]!==0||(h.children.length===0&&!h.textContent)))metrics.zeroBlank++;}
    if(tile.attrs['aria-label']==='domino '+a+' '+b)metrics.labels++;
    if(halves.every(h=>h.attrs['aria-hidden']==='true'))metrics.halfHidden++;
    tile.events.click?.();if(calls===1&&tile.tag==='button'&&tile.type==='button'&&tile.className==='dom-tile in-hand selected')metrics.clicks++;
    const passive=build.tileEl([a,b],'on-board');if(!passive.events.click&&passive.attrs['aria-label']===tile.attrs['aria-label'])metrics.noBoardClick++;
  }
  for(let n=0;n<=6;n++){
    const half=build.halfEl(n),positions=half.children.map((x,i)=>x.className==='on'?((Math.floor(i/3)+1)+' / '+(i%3+1)):null).filter(Boolean);
    if(half.children.length===9&&eq(positions,expected[n]))metrics.allFivesBoard++;
  }
  const halfRule=css.match(/\.dom-half\s*\{([^}]+)\}/)?.[1]||'';
  metrics.css3x3=/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/.test(halfRule)&&/grid-template-rows:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/.test(halfRule);
  return metrics;
}

const js=readFileSync(new URL('../../../axiom0-casino/floor/dominoes.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../../../axiom0-casino/floor/floor.css',import.meta.url),'utf8');
if(process.argv[2]&&process.argv[3]) console.log('Parent',JSON.stringify(inspectDominoes(readFileSync(process.argv[2],'utf8'),readFileSync(process.argv[3],'utf8')),null,2));
const actual=inspectDominoes(js,css);
console.log('Candidate',JSON.stringify(actual,null,2));
if(actual.oriented!==49||actual.counts!==49||actual.canonical!==49||actual.zeros!==13||actual.zeroBlank!==13||actual.labels!==49||actual.clicks!==49||actual.noBoardClick!==49||actual.halfHidden!==49||actual.allFivesBoard!==7||!actual.css3x3)process.exitCode=1;
