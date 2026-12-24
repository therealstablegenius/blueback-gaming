// Store editions: the same game page with its own name, icon and manifest. One listing per game.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export const STORE_PAGES=[
 {page:'truth-ave-store.html',city:'kc',icon:'truth-ave-icon',name:'Truth Ave Relay',short:'Truth Ave',theme:'#07080c',
  description:'A first-person 3D chase through real Kansas City streets. Finish eight tasks to open Truth Ave, and a ninth to keep your soul, before Howard catches you.'},
 {page:'truth-ave-store-ldn.html',city:'ldn',icon:'werewolf-icon',name:'Kansas City Werewolf in London',short:'KC Werewolf',theme:'#070b16',
  description:'Bitten on Truth Ave, loose in London. Nine stages and nine nightmares from Covent Garden to Big Ben, by claw, hoof and Tube, to break the curse before the moon wins.'},
];
export function manifestFor(g){
 const at='/casino-floor/'+g.page,icon=(n,purpose)=>({src:`/casino-floor/${g.icon}-${purpose==='maskable'?'maskable-':''}${n}.png`,sizes:`${n}x${n}`,type:'image/png',purpose});
 return {id:at,name:g.name,short_name:g.short,description:g.description,lang:'en-US',start_url:at,scope:at,display:'standalone',display_override:['fullscreen','standalone'],orientation:'any',
  background_color:g.theme,theme_color:g.theme,categories:['games','action'],icons:[icon(192,'any'),icon(512,'any'),icon(512,'maskable')]};
}
export function writeStorePages(target){
 const src=readFileSync(join(target,'truth-ave.html'),'utf8');
 for(const g of STORE_PAGES){
  const base=g.page.replace('.html','');
  let html=src.replace(/<title>[^<]*<\/title>/,`<title>${g.name}</title>`).replace(/(<meta name="description" content=")[^"]*/,(_,a)=>a+g.description)
   .replace('</title>',`</title>\n<meta name="bb-store" content="${g.city}">\n<meta name="theme-color" content="${g.theme}">\n<link rel="manifest" href="${base}.webmanifest">\n<link rel="icon" type="image/png" href="${g.icon}-192.png">\n<link rel="apple-touch-icon" href="${g.icon}-192.png">`)
   .replace('</body>','<script type="module" src="game-pwa.js"></script>\n</body>');
  if(!html.includes('bb-store')||!html.includes('game-pwa.js'))throw Error('Store page template changed: '+g.page);
  writeFileSync(join(target,g.page),html);writeFileSync(join(target,base+'.webmanifest'),JSON.stringify(manifestFor(g),null,1));
 }
}
