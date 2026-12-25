/** A story-specific adaptation of Wicked Cricket's Company: quiet, witnesses
 * behind the player, and a presence that remembers play patterns. Presentation
 * only: never changes collision, health, supplies or the canonical plot.
 */
export const WHISPERS=Object.freeze([
  ['The ledger has one name left. It knows when you come back.','The skin is empty. The room is not.'],
  ['They have learned your schedule. You keep the same hours.','There is room in the nursery for another name.'],
  ['You heard it below the floor. It heard you above it.','The marks go both ways. You are not the first to notice.'],
  ['He put the date in the book before you arrived.','Tomorrow has already been written down.'],
  ['It kept the shoe dry while the river took everything else.','Something counted every step you took through the water.'],
  ['The plate is warm. Nobody has touched the stove.','It has set a place for you, too.'],
  ['That was not the bird. It knows which voice you miss.','Listen again. There is a pause where you should answer.'],
  ['No pets allowed. It never said nobody could live here.','There is another name on the lease. Read it backwards.'],
  ['The chair has been facing you the entire time.','They were fed after he stopped coming.'],
  ['Five plates are enough. Count them again.','You did not hear the sixth place being set.'],
  ['The furniture remembers exactly where you stood.','One room has not been arranged yet.'],
  ['Your name was on the box before you had this job.','Nobody ever told her when you would arrive.'],
  ['You brought the job home. The job did not end.','The dispatcher knows the sound of your own front door.']
].map(row=>Object.freeze(row)));
const PATTERNS=Object.freeze({
  rush:'It knows the sound of your hurried steps.',
  work:'It waits until your hands are busy.',
  still:'It knows where you stop to hold your breath.',
  return:'It recognizes the path you keep taking.'
});
export const PRESENCE_LINES=Object.freeze([...WHISPERS.flat(),...Object.values(PATTERNS),'The room has gone quiet.','Something is standing behind you.','It does not move when you look at it.']);
const isDanger=r=>!r.p.ground||r.p.hurt>0||r.water>r.p.y+8||['STALK','TELL','LUNGE'].includes(r.thing?.state)||r.foes.some(f=>Math.abs(f.x-r.p.x)<60);
export class Presence{
  constructor(n,{kept=0,fled=0}={}){
    this.n=n;this.trail=[];this.at=[];this.state='AWAY';this.count=0;
    this.wait=Math.max(11,24-n*.55-kept*.4-fled*.45);this.seen=0;this.creep=0;
    this.pattern={rush:0,work:0,still:0,return:0};this.lastFace=0;this.lastX=0;this.clock=0;this.message='';
  }
  get quiet(){return this.state!=='AWAY';}
  behind(r,from=94){const p=r.p;return this.trail.filter(q=>Math.abs(q.y-p.y)<28&&(p.x-q.x)*p.face>=from&&Math.abs(p.x-q.x)<430).sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x));}
  dominant(){return Object.keys(this.pattern).sort((a,b)=>this.pattern[b]-this.pattern[a])[0];}
  place(r,n,from){const out=[];for(const q of this.behind(r,from)){if(out.length>=n)break;if(out.every(o=>Math.abs(o.x-q.x)>48))out.push({...q});}return out;}
  end(r,speak){if(speak){const row=WHISPERS[this.n-1],key=this.dominant();const line=(this.count%2===0||r.storyIndex<r.beats.length*.5)&&this.pattern[key]>3?PATTERNS[key]:row[(this.count-1)%row.length];this.message=line;r.say('presence-line',line);}
    this.state='AWAY';this.at=[];this.wait=Math.max(10,31-this.n*.65-this.count*1.7);this.seen=0;
  }
  step(r,dt,i={}){
    const p=r.p;this.clock+=dt;
    if(p.ground){const last=this.trail.at(-1);if(!last||Math.abs(last.x-p.x)>=52){this.trail.push({x:p.x,y:p.y});if(this.trail.length>75)this.trail.shift();}}
    if(Math.abs(p.vx)>145)this.pattern.rush+=dt;
    if(i.f)this.pattern.work+=dt;
    if(p.still)this.pattern.still+=dt;
    if(p.face!==this.lastFace&&this.lastFace!==0)this.pattern.return+=1.2;this.lastFace=p.face;
    if(isDanger(r)){if(this.state!=='AWAY')this.end(r,false);return;}
    // Familiar habits shorten the silence before the next appearance. No hidden
    // damage or unfair attack: the Company waits where the worker is vulnerable
    // psychologically, not where the physics would force a loss.
    const habit=this.dominant(),repeated=this.pattern[habit]>6;
    const matching=(habit==='rush'&&Math.abs(p.vx)>145)||(habit==='work'&&i.f)||(habit==='still'&&p.still)||(habit==='return'&&this.pattern.return>6);
    this.wait-=dt*(this.state==='AWAY'&&repeated&&matching?1.3:1);
    if(this.state==='AWAY'){
      if(this.wait>0)return;
      if(this.behind(r,112).length){this.state='HUSH';this.wait=2.4;r.say('presence-hush','The room has gone quiet.');}
      else this.wait=3;
      return;
    }
    if(this.state==='HUSH'){
      if(this.wait>0)return;
      this.at=this.place(r,Math.min(3,1+Math.floor(this.count/2)),Math.max(78,188-this.count*18-(repeated?20:0)));
      if(!this.at.length){this.end(r,false);return;}
      this.count++;this.state='HERE';this.wait=14;this.creep=4;this.seen=0;r.say('presence-here',repeated?PATTERNS[habit]:'Something is standing behind you.');return;
    }
    const visible=this.at.some(q=>(q.x-p.x)*p.face>0&&Math.abs(q.x-p.x)<440);
    if(visible){if(!this.seen)r.say('presence-seen','It does not move when you look at it.');this.seen+=dt;}
    else {this.seen=0;this.creep-=dt;if(this.creep<=0){this.creep=repeated?2.6:3.1;const close=this.place(r,this.at.length,Math.max(66,145-this.count*14-(repeated?18:0)));if(close.length)this.at=close;}}
    if(this.seen>=1.5||this.wait<=0)this.end(r,true);
  }
}
