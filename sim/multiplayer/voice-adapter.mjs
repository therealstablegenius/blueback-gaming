// Browser-side optional speech rendering of server-authored fictional dialogue.
// No microphone, no recording, no voice cloning, no cloud speech,
// no automated call initiation. UI integration and device testing remain pending.
export function createLocalSpeech({synth,Utterance,hasUserActivation=()=>false}={}){
  let enabled=false;
  return {
    enable(){if(!hasUserActivation())return false;enabled=true;return true;},
    disable(){enabled=false;synth?.cancel?.();},
    speak(text,{npcId='npc:demo:maya'}={}){
      if(!enabled||!synth||typeof Utterance!=='function'||typeof text!=='string'||!text.trim()||text.length>500)return {status:'unavailable',transcript:text};
      const voices=(synth.getVoices?.()??[]).filter(v=>v.localService===true&&/^en(?:-|$)/i.test(v.lang??''));
      if(!voices.length)return {status:'local-voice-unavailable',transcript:text};
      const utterance=new Utterance(text);
      const index=[...String(npcId)].reduce((n,c)=>n+c.charCodeAt(0),0)%voices.length;
      utterance.voice=voices[index];utterance.lang=voices[index].lang;utterance.rate=1;
      // Avoid stacking repeated greetings; a deliberate new interaction replaces it.
      synth.cancel?.();synth.speak(utterance);
      return {status:'queued-local-speech',transcript:text};
    }
  };
}
