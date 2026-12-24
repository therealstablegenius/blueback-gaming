import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STATIONS,MENU,createGarden,stepGarden,enterStation,leaveStation,eatMeal,tableConversation,youtubeId,bulletins} from '../public/the-don/garden-core.js';
import {readGarden,visitGarden,gardenStats,recordRescue} from '../public/the-don/garden-profile.js';
const store=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}}
test('all 11 stations accessible, persistent tour achievement and 24 named local personnel',()=>{
 const s=createGarden('ally',0),storage=store();assert.equal(s.people.length,24);
 for(const st of STATIONS){s.player.x=st.x;s.player.z=st.z;assert.ok(enterStation(s,st.id));visitGarden(storage,st.id);leaveStation(s)}
 assert.equal(gardenStats(readGarden(storage)).visits,11);assert.ok(readGarden(storage).commendations.includes('garden-tour'));
});
test('mess meals and role-aware original conversations persist, with cooldown',()=>{
 const s=createGarden('ally',0),storage=store(),mess=STATIONS.find(s=>s.id==='mess');s.player.x=mess.x;s.player.z=mess.z;assert.ok(enterStation(s,'mess'));assert.ok(s.seated);
 assert.ok(eatMeal(s,storage,'roast'));assert.equal(eatMeal(s,storage,'pasta'),null);for(let i=0;i<40;i++)stepGarden(s,.06);assert.ok(eatMeal(s,storage,'pasta'));
 assert.equal(readGarden(storage).meals,2);assert.equal(readGarden(storage).lastMeal,'pasta');recordRescue(storage,1,3);
 assert.match(tableConversation('meal',readGarden(storage),1,'ally').text,/Pasta/);assert.match(tableConversation('team',readGarden(storage),1,'don').text,/3 protected/);assert.equal(tableConversation('team',readGarden(storage),1,'don').speaker,'Coalition partner');leaveStation(s);assert.equal(eatMeal(s,storage,'fruit'),null);
});
test('video URL constraints and an offline rotating local bulletin',()=>{
 assert.equal(youtubeId('https://www.youtube.com/watch?v=abcdefghijk'),'abcdefghijk');assert.equal(youtubeId('https://youtu.be/abcdefghijk'),'abcdefghijk');assert.equal(youtubeId('https://evil.example/watch?v=abcdefghijk'),null);assert.equal(youtubeId('javascript:alert(1)'),null);assert.equal(youtubeId('http://www.youtube.com/watch?v=abcdefghijk'),null);
 assert.ok(bulletins({},1).some(x=>x.includes('20,000')));
});
