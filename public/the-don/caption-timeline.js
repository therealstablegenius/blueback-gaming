// A local display clock for captions and their authored facial context.
// It never starts media; restoring a caption must not enqueue its recording again.
export class CaptionTimeline{
 constructor(){this.clear();}
 clear(){this.active=null;this.suspended=null;}
 show(text,duration,context,now){
  this.active={text,context,until:now+Math.max(0,duration)*1000};
  return this.active;
 }
 expired(now){return !this.active||now>=this.active.until;}
 suspend(now,{keepActive=false}={}){
  const active=this.active;
  this.suspended=active&&active.text&&(keepActive||!this.expired(now))
   ?{text:active.text,context:active.context,remaining:Math.max(keepActive?250:0,active.until-now)}:null;
  this.active=null;
 }
 restore(now){
  const saved=this.suspended;this.suspended=null;
  this.active=saved?{text:saved.text,context:saved.context,until:now+saved.remaining}:null;
  return this.active;
 }
}
