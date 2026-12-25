/** The original tales, staged as discoveries instead of arbitrary distance markers.
 * Each pair is [trigger, cumulative exclusive sentence index]. A completed case must
 * expose every original sentence, in order; revisiting a room cannot repeat a beat.
 * No changes to the author's story text, evidence requirements or endings.
 */
export const STORY_PLAN=Object.freeze({
  1:[['room:0',2],['truth:0',3],['room:2',5],['truth:1',6],['truth:2',7]],
  2:[['room:0',1],['truth:0',2],['truth:1',3],['truth:2',6]],
  3:[['room:0',2],['truth:0',3],['truth:1',4],['truth:2',7]],
  4:[['room:0',1],['room:1',4],['truth:1',7],['truth:2',9]],
  5:[['room:0',1],['clean:0',2],['truth:1',4],['sight:0',5],['clean:2',6],['truth:2',7]],
  6:[['room:0',3],['sight:0',6],['truth:1',7],['truth:0',8],['truth:2',10]],
  7:[['room:0',2],['sight:0',5],['truth:0',6],['truth:1',8],['truth:2',9]],
  8:[['room:0',2],['truth:0',3],['room:2',7],['truth:1',8],['truth:2',11],['clean:3',12]],
  9:[['room:0',1],['room:1',2],['truth:0',3],['room:2',4],['sight:0',6],['truth:2',9]],
  10:[['room:0',1],['truth:0',3],['sight:0',4],['truth:1',6],['truth:2',9]],
  11:[['room:0',5],['truth:0',7],['truth:1',8],['truth:2',10]],
  12:[['room:0',1],['room:1',4],['truth:0',5],['truth:1',7],['truth:2',10]],
  13:[['room:0',4],['clean:0',5],['sight:0',7],['truth:1',8]]
});

export function anchoredBeats(n,lines){
  const plan=STORY_PLAN[n];if(!plan||plan.at(-1)[1]!==lines.length)throw Error('Story plan mismatch in house '+n);
  let start=0;return plan.flatMap(([trigger,end])=>{const list=lines.slice(start,end).map(line=>({trigger,line}));start=end;return list;});
}
export function unlocked(r,trigger){
  const [type,index]=trigger.split(':'),i=Number(index);
  if(type==='room')return !!r.visitedRooms?.[i];
  if(type==='truth')return !!r.truths[i]?.got;
  if(type==='clean')return r.stains[i]?.done>=r.stains[i]?.work;
  if(type==='sight')return !!r.sights[i]?.seen;
  return false;
}
export function advanceStory(r){
  const room=r.L.rooms.findIndex(q=>r.p.x>=q.x0&&r.p.x<q.x1);
  if(room>=0)r.visitedRooms[room]=true;
  // Gates accumulate even if the player investigates rooms in a different order.
  // Only the next canonical sentence may advance the story.
  while(r.storyIndex<r.beats.length&&unlocked(r,r.beats[r.storyIndex].trigger)){
    const b=r.beats[r.storyIndex++];b.said=true;r.say('beat',b.line);
  }
}
export function storyTarget(r){
  const beat=r.beats[r.storyIndex];if(!beat||unlocked(r,beat.trigger))return null;
  const [type,index]=beat.trigger.split(':'),i=Number(index);
  if(type==='room'){
    const q=r.L.rooms[i];return {x:q.x0+30,y:0,kind:'scene',label:'Enter '+q.name};
  }
  if(type==='truth'){const q=r.truths[i];return {...q,kind:'truth',label:'Document the evidence'};}
  if(type==='clean'){const q=r.stains[i];return {...q,kind:'stain',label:q.label};}
  if(type==='sight'){const q=r.sights[i];return {...q,y:0,kind:'scene',label:'Observe the scene'};}
  return null;
}
