// Separate reserve bus: no music assets, no network or TTS synthesis. Existing audio workstream is not altered.
// Approved future original score/recorded dialogue can subscribe to the events; subtitles remain authoritative.
export class AudioDirector{
 constructor(){this.enabled=false;this.listeners=new Set();this.cues=[]}
 setEnabled(v){this.enabled=!!v}
 cue(id,detail={}){const e={id,detail,enabled:this.enabled,time:performance.now()};this.cues.push(e);if(this.cues.length>40)this.cues.shift();for(const f of this.listeners)f(e);window.dispatchEvent(new CustomEvent('wtmc:cue',{detail:e}))}
 subscribe(f){this.listeners.add(f);return ()=>this.listeners.delete(f)}
}
