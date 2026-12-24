// Original alternate-history game dialogue. These are NOT quotations or real events.
// Shared squad memories store only a small allowlist of fictional running-joke topics.
const entries=(prefix,lines)=>lines.map(([text,motif],i)=>Object.freeze({id:prefix+'-'+i,text,motif:motif||null}));
const DON={
  1:[['My next meeting is going to involve a chair and some coffee. Very ambitious.','coffee'],['I asked for a quiet afternoon. Apparently the itinerary had other ideas.'],['We make a pretty good team. Not that I had any doubts.']],
  2:[['The shade here is in very high demand. I understand why.'],['I would put a roof over this entire place. A beautiful roof. Might take a while.','roof'],['A little downtime. Finally, something that arrived ahead of schedule.']],
  3:[['This map needs a button that says, congratulations, you are not lost.','map'],['Sand everywhere. Even the sand has sand.'],['I have seen some very big folders. This one has an entire desert attached to it.']],
  4:[['The meeting invitation said waterfront. They left out a few details.'],['A spectacular view. An absolutely terrible place to wear dress shoes.'],['I prefer negotiations where the chairs stay in the room.']],
  5:[['We recover any more paperwork and I am requesting a paperwork exemption.','paperwork'],['Imagine the filing cabinet. Enormous. Probably needs its own zip code.'],['This archive is a lot more organized than my glove compartment.']],
  6:[['I was promised an island. Very nice island. Surprisingly few deck chairs.'],['Our coalition has excellent teamwork. Even the schedule is starting to cooperate.'],['Next time we have a meeting here, somebody should bring a folding chair.']],
  7:[['I found the shade. An incredible achievement. I intend to take full credit for the shade.'],['It is a wonderful skyline. The walking tour is a little excessive.'],['A water bottle may be the best luxury item in the world today.']],
  8:[['A garden with a mountain view. Finally, someone understood the assignment.'],['I would plant tomatoes here. The greatest tomatoes. We might need a gardener.','garden'],['The scenery gets five stars. The walk up here gets considerably fewer.']],
  9:[['When this is over, I am putting “quiet afternoon” back on the calendar.'],['A very dramatic building. I would have gone with a little more natural light.'],['Our next meeting should be about absolutely nothing. What a concept.']]
};
const PARTNER={
  1:[['Permission to put coffee on the official supply request?','coffee'],['Sir, next time I am reading the entire itinerary.']],
  2:[['If we find shade, I propose we declare it headquarters.'],['We can submit a request for a roof. A very large request.','roof']],
  3:[['The map says we are here. I am delighted the map has that much confidence.','map'],['I believe my boots are now legally part of the desert.']],
  4:[['Great waterfront view, sir. I may leave a very unusual travel review.'],['I have started to appreciate meetings that come with chairs.']],
  5:[['I can confirm the archive did not come with a filing assistant.','paperwork'],['At this rate, our next mission will be finding a bigger filing cabinet.']],
  6:[['An island assignment. I somehow forgot to pack the deck chair.'],['Remind me to put a beach holiday on the calendar after this.']],
  7:[['The water bottle is now my most treasured possession.'],['I nominate that patch of shade for a service award.']],
  8:[['I think the mountain is charging us for every step.'],['If we start a tomato garden, I volunteer to taste-test.','garden']],
  9:[['Once this is done, I vote for the least dramatic meeting in history.'],['A quiet afternoon sounds like a very good strategic objective.']]
};
const GENERAL={
  ally:[['You and I should have a meeting about how few meetings we should have.'],['I have a tremendous talent for finding the most complicated way to take a walk.'],['We are making excellent time. My shoes have filed a formal complaint.']],
  don:[['I think we have earned the right to sit down for at least five minutes.'],['Whoever planned this route owes us a comfortable chair.'],['I am keeping a list of places we should visit when nothing exciting is happening.']]
};
const CALLBACKS={
  coffee:{ally:'Remember the coffee proposal? Still on the agenda. We are very persistent people.',don:'The coffee proposal survives another assignment. I salute its endurance.'},
  roof:{ally:'That beautiful roof we discussed? I am still accepting design proposals.',don:'I have not forgotten the roof proposal. We should get an estimate.'},
  map:{ally:'Remember the map button? Congratulations, we are still not lost. Probably.',don:'The map is showing exceptional confidence again. Just like last time.'},
  paperwork:{ally:'Our paperwork exemption is still pending. Naturally, there was paperwork.',don:'The paperwork exemption request seems to have generated more paperwork.'},
  garden:{ally:'Those tremendous tomatoes are still on the agenda. No pressure on the gardener.',don:'I am still willing to taste-test the tomatoes when we get that garden.'}
};
const DEBRIEF={
  ally:['Fantastic work. Our next assignment should be finding two very comfortable chairs.','That went well. I am declaring the next five minutes a tremendous vacation.','We handled that beautifully. Now I want a meeting about absolutely nothing.'],
  don:['Mission accomplished. I am filing a request for two chairs and a very boring afternoon.','We did it, sir. This may be our first appointment that ends ahead of schedule.','I think we deserve an award for teamwork. I would also accept lunch.']
};
export function debriefJoke(episode,mode){return DEBRIEF[mode==='don'?'don':'ally'][(episode-1)%3]||null;}
export const JOKE_MOTIFS=Object.freeze(Object.keys(CALLBACKS));
export const HUMOR_LINE_COUNT=Object.values(DON).flat().length+Object.values(PARTNER).flat().length+Object.values(GENERAL).flat().length+JOKE_MOTIFS.length*2+Object.values(DEBRIEF).flat().length;
export function validMotif(value){return typeof value==='string'&&JOKE_MOTIFS.includes(value)?value:null;}
export function jokeCandidates(episode,mode,priorMotifs=[]){
  const role=mode==='don'?'don':'ally',bank=role==='don'?PARTNER:DON;
  const callbacks=[...new Set(priorMotifs)].filter(validMotif).reverse().map(motif=>({id:'callback-'+role+'-'+motif,text:CALLBACKS[motif][role],motif:null,callback:motif}));
  return [...callbacks,...entries(role+'-'+episode,bank[episode]||[]),...entries(role+'-general',GENERAL[role])];
}
const near=(p,a,b,r)=>Math.min(Math.hypot(p.x-a.x,p.z-a.z),Math.hypot(p.x-b.x,p.z-b.z))<r;
// Conservative presentation gate; does not alter AI, combat, score or mission simulation.
export function calmForReflection(s){
  if(s.status!=='playing'||s.extraction||s.player.hp<65||s.ally.hp<65||Math.hypot(s.player.x-s.ally.x,s.player.z-s.ally.z)>5)return false;
  if(s.shieldActive>0||s.damageCd>0||s.events?.length||s.episode.mode==='defend'&&s.beacon.hp<75)return false;
  if(s.drones?.some(d=>d.hp>0&&near(d,s.player,s.ally,21))||s.boss?.hp>0&&near(s.boss,s.player,s.ally,30))return false;
  if(s.enemyShots?.some(p=>near(p,s.player,s.ally,14))||s.shots?.some(p=>near(p,s.player,s.ally,10)))return false;
  return true;
}
export function calmForHumor(s,c){
  return c.morale>=45&&c.trust>=45&&calmForReflection(s);
}
