import {mkdirSync,cpSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
for (const flavor of ['before','after']) {
  const repo=resolve(flavor), target=join(repo,'hosted');
  mkdirSync(target,{recursive:true});
  const soloDir=join(target,'solitaire');mkdirSync(soloDir);
  for(const name of ['game.js','rules.js','platform.js','style.css'])cpSync(join(repo,'portal','solitaire',name),join(soloDir,name));
  const soloHtml=readFileSync(join(repo,'portal','solitaire','index.html'),'utf8')
    .replace('<!--PLATFORM_SDK-->','')
    .replace('<header id="hud">','<header id="hud"><a class="mode-back" href="/room?game=solitaire">← Game modes</a>')
    .replace('<main id="board"','<p class="single-note">Single player · No wagers · Progress saved on this device</p><main id="board"');
  writeFileSync(join(soloDir,'index.html'),soloHtml);
  // Host navigation, no changes to the card rules or marketplace editions.
  writeFileSync(join(soloDir,'style.css'),readFileSync(join(soloDir,'style.css'),'utf8')+
    '\n.mode-back{color:#f4efe2;border:1px solid #d4af5f;border-radius:8px;padding:8px;font-size:13px;text-decoration:none;white-space:nowrap;touch-action:manipulation}.single-note{font-size:12px;text-align:center;padding:4px 6px;color:#dfe6ef}.mode-back:focus-visible{outline:2px solid white;outline-offset:2px}@media(prefers-reduced-motion:reduce){.card,.card.hint,.card.shake,.slot.hint,#board.won .card,#splash,#toast{animation:none!important;transition:none!important}}\n');

}
